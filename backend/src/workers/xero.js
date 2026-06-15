'use strict';

const path = require('path');
const fs = require('fs');
const { XeroClient, Invoice, LineItem, Contact, Invoices, Contacts, Phone, Item, Items } = require('xero-node');

const TOKENS_PATH = path.resolve(__dirname, '../../tokens.json');

class XeroWorker {
  constructor() {
    this.client = new XeroClient({
      clientId: process.env.XERO_CLIENT_ID,
      clientSecret: process.env.XERO_CLIENT_SECRET,
      redirectUris: [process.env.XERO_REDIRECT_URI],
      scopes: ['accounting.contacts', 'accounting.transactions', 'accounting.settings', 'offline_access'],
    });

    this.tenantId = process.env.XERO_TENANT_ID || null;

    this._loadStoredTokens();
  }

  _loadStoredTokens() {
    try {
      if (!fs.existsSync(TOKENS_PATH)) return;
      const stored = JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf8'));
      console.log('stored tokens:', stored);
      if (stored.tokenSet) {
        this.client.setTokenSet(stored.tokenSet);
      }
      if (stored.tenantId) {
        this.tenantId = stored.tenantId;
      }
    } catch {
      // tokens.json is malformed — ignore and require re-auth
    }
  }

  _persistTokens(tokenSet, tenantId) {
    const stored = {
      tokenSet,
      tenantId: tenantId ?? this.tenantId,
      connectedAt: new Date().toISOString(),
    };
    fs.writeFileSync(TOKENS_PATH, JSON.stringify(stored, null, 2));
  }

  setTokenSet(tokenSet) {
    this.client.setTokenSet(tokenSet);
  }

  async _refreshIfNeeded() {
    const tokenSet = this.client.readTokenSet();
    
    if (!tokenSet || !tokenSet.expires_at) return;

    const expiresAt = tokenSet.expires_at * 1000;
    const isExpired = Date.now() >= expiresAt - 60_000; // refresh 60s before expiry

    console.log('isExpired', isExpired);
    console.log('refresh_token', tokenSet.refresh_token);

    if (isExpired) {
      if (!tokenSet.refresh_token) {
        throw new Error('Xero token is expired and missing refresh_token — re-authenticate via /auth/xero');
      }
      await this.client.initialize();
      const newTokenSet = await this.client.refreshToken();
      console.log('newTokenSet', newTokenSet);
      this.client.setTokenSet(newTokenSet);
      this._persistTokens(newTokenSet);
    }
  }

  // ---------------------------------------------------------------------------
  // Contacts
  // ---------------------------------------------------------------------------

  async createContact(data) {
    await this._refreshIfNeeded();

    const contact = new Contact();
    contact.name = data.name;

    if (data.first_name) contact.firstName = data.first_name;
    if (data.last_name) contact.lastName = data.last_name;
    if (data.email) contact.emailAddress = data.email;

    const contacts = new Contacts();
    contacts.contacts = [contact];
    
    const response = await this.client.accountingApi.createContacts(this.tenantId, contacts);

    return response.body.contacts[0];
  }

  async updateContact(xeroContactId, data) {
    await this._refreshIfNeeded();

    const contact = new Contact();
    contact.contactID = xeroContactId;

    if (data.name) contact.name = data.name;
    if (data.first_name) contact.firstName = data.first_name;
    if (data.last_name) contact.lastName = data.last_name;
    if (data.email) contact.emailAddress = data.email;

    const contacts = new Contacts();
    contacts.contacts = [contact];

    const response = await this.client.accountingApi.updateContact(
      this.tenantId,
      xeroContactId,
      contacts
    );
    return response.body.contacts[0];
  }

  async deleteContact(xeroContactId) {
    await this._refreshIfNeeded();

    await this.client.accountingApi.deleteContact(this.tenantId, xeroContactId);
    return true;
  }

  async fetchContacts(options = {}) {
    await this._refreshIfNeeded();

    const { page = 1, pageSize, where, searchTerm } = options;
    const response = await this.client.accountingApi.getContacts(
      this.tenantId,
      undefined,   // ifModifiedSince
      where,
      undefined,   // order
      undefined,   // ids
      undefined,   // accountNumber
      undefined,   // includeArchived
      undefined,   // summaryOnly
      searchTerm,
      pageSize,
      page
    );
    return response.body.contacts ?? [];
  }

  async fetchContact(xeroContactId) {
    await this._refreshIfNeeded();

    const response = await this.client.accountingApi.getContact(this.tenantId, xeroContactId);
    return response.body.contacts[0];
  }

  // ---------------------------------------------------------------------------
  // Invoices
  // ---------------------------------------------------------------------------

  _buildInvoice(invoiceData, items = []) {
    const invoice = new Invoice();

    invoice.type = 'ACCREC';

    invoice.contact = { contactID: invoiceData.contactId };

    invoice.date = invoiceData.date;
    if (invoiceData.dueDate) invoice.dueDate = invoiceData.dueDate;
    if (invoiceData.invoiceNumber) invoice.invoiceNumber = invoiceData.invoiceNumber;
    if (invoiceData.reference) invoice.reference = invoiceData.reference;

    const statusMap = {
      DRAFT: Invoice.StatusEnum.DRAFT,
      SUBMITTED: Invoice.StatusEnum.SUBMITTED,
      AUTHORISED: Invoice.StatusEnum.AUTHORISED,
      PAID: Invoice.StatusEnum.PAID,
      REPEATING: Invoice.StatusEnum.DRAFT,
    };

    invoice.status = statusMap[invoiceData.status] ?? Invoice.StatusEnum.DRAFT;

    invoice.lineItems = items.map((item) => {
      const line = new LineItem();
      if (item.itemCode) line.itemCode = item.itemCode;
      if (item.description) line.description = item.description;
      line.quantity = parseFloat(item.quantity ?? 1);
      line.unitAmount = parseFloat(item.unitAmount ?? 0);
      if (item.discountRate != null) line.discountRate = parseFloat(item.discountRate);
      if (item.accountCode) line.accountCode = item.accountCode ?? '200';
      if (item.taxType) line.taxType = item.taxType;
      if (item.taxAmount) line.taxAmount = item.taxAmount;
      return line;
    });

    return invoice;
  }

  async _ensureItemCodesExist(lineItems) {
    const codes = [...new Set(lineItems.map((i) => i.itemCode).filter(Boolean))];
    if (!codes.length) return;

    const codeToDescription = new Map(
      lineItems.filter((i) => i.itemCode).map((i) => [i.itemCode, i.description])
    );

    const response = await this.client.accountingApi.getItems(this.tenantId);
    const existingCodes = new Set((response.body.items ?? []).map((i) => i.code));

    const missing = codes.filter((code) => !existingCodes.has(code));
    if (!missing.length) return;

    const items = missing.map((code) => ({
      code,
      name: code,
      description: codeToDescription.get(code) || code
    }));

    const batch = {
      items
    };

    console.log(batch);

    try {
      await this.client.accountingApi.createItems(this.tenantId, batch);
    } catch (error) {
      console.error(JSON.parse(error));
      throw new Error(JSON.parse(error));
    }
  }

  async createInvoice(invoiceData, items = []) {
    await this._refreshIfNeeded();

    if (items.length > 0) {
      await this._ensureItemCodesExist(items);
    }

    const invoice = await this._buildInvoice(invoiceData, items);

    const invoices = new Invoices();
    invoices.invoices = [invoice];

    try {
      const response = await this.client.accountingApi.createInvoices(this.tenantId, invoices);
      return response.body.invoices[0];
    } catch (error) {
      const parsedError = JSON.parse(error)
      const message =
        parsedError?.response?.body?.Elements?.[0]?.ValidationErrors?.[0]?.Message ||
        JSON.stringify(parsedError)
      throw new Error(message);
    }
  }

  async updateInvoice(xeroInvoiceId, invoiceData, items = []) {
    await this._refreshIfNeeded();

    if (items.length > 0) {
      await this._ensureItemCodesExist(items);
    }

    const invoice = this._buildInvoice(invoiceData, items);
    invoice.invoiceID = xeroInvoiceId;

    const invoices = new Invoices();
    invoices.invoices = [invoice];

    try {
      const response = await this.client.accountingApi.updateInvoice(this.tenantId, xeroInvoiceId, invoices);
      return response.body.invoices[0];
    } catch (error) {
      const parsedError = JSON.parse(error)
      const message =
        parsedError?.response?.body?.Elements?.[0]?.ValidationErrors?.[0]?.Message ||
        JSON.stringify(parsedError)
      throw new Error(message);
    }
  }

  async fetchInvoices(options = {}) {
    if (!this.tenantId) throw new Error('XERO_TENANT_ID is not set');

    const tokenSet = this.client.readTokenSet();
    if (!tokenSet) throw new Error('Xero is not authenticated — no token set');

    await this._refreshIfNeeded();

    const { page = 1, pageSize, statuses, contactIDs, where } = options;
    const response = await this.client.accountingApi.getInvoices(
      this.tenantId,
      undefined,   // ifModifiedSince
      where,
      undefined,   // order
      undefined,   // ids
      undefined,   // invoiceNumbers
      contactIDs,
      statuses,
      page,
      undefined,   // includeArchived
      undefined,   // createdByMyApp
      undefined,   // unitdp
      undefined,   // summaryOnly
      pageSize
    );
    return response.body.invoices ?? [];
  }

  async fetchInvoice(xeroInvoiceId) {
    await this._refreshIfNeeded();

    const response = await this.client.accountingApi.getInvoice(this.tenantId, xeroInvoiceId);
    return response.body.invoices[0];
  }

}

module.exports = new XeroWorker();
