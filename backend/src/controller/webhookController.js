'use strict';

const crypto = require('crypto');
const xeroWorker = require('../workers/xero');
const { Invoice, InvoiceItem, Contact } = require('../models');

const verifySignature = async (rawBody, signature) => {
  const key = process.env.XERO_WEBHOOK_KEY;
  if (!key) return false;

  const hmac = crypto.createHmac('sha256', key).update(rawBody).digest('base64');
  return hmac === signature;
};

const handleWebhook = async (req, res) => {
  console.log('[webhook] POST received');
  console.log('[webhook] headers:', JSON.stringify(req.headers, null, 2));
  console.log('[webhook] raw body:', req.body?.toString());

  const signature = req.headers['x-xero-signature'];
  console.log('[webhook] x-xero-signature:', signature);

  if (!verifySignature(req.body, signature)) {
    console.log('[webhook] signature verification FAILED — returning 401');
    return res.status(401).end();
  }

  console.log('[webhook] signature verified OK');
  const payload = JSON.parse(req.body.toString());

  /** Intent to Receive — Xero sends this with an empty events array to validate the endpoint */
  if (!payload.events || payload.events.length === 0) {
    console.log('[webhook] ITR validation passed — returning 200');
    return res.status(200).end();
  }

  for (const event of payload.events) {
    console.log(`[webhook] event: ${event.eventCategory} ${event.eventType} — ${event.resourceId}`);
    if (event.eventCategory == 'INVOICE') {
      await handleInvoiceWebhook(event);
      break;
    }

    if (event.eventCategory == 'CONTACT') {
      await handleContactWebhook(event);
    }
  }

  res.status(200).end();
};


const handleInvoiceWebhook = async (event) => {
  try {
    const xeroInvoice = await xeroWorker.fetchInvoice(event.resourceId);
    const dbContact = await Contact.findOne({ where: { xero_contact_id: xeroInvoice.contact.contactID } });

    const invoiceFields = {
      contact_id: dbContact?.id ?? null,
      invoice_number: xeroInvoice.invoiceNumber,
      reference: xeroInvoice.reference,
      status: xeroInvoice.status,
      type: xeroInvoice.type,
      issue_date: xeroInvoice.date,
      due_date: xeroInvoice.dueDate,
      total_amount: xeroInvoice.total ?? 0,
      amount_paid: xeroInvoice.amountPaid ?? 0,
    };

    const lineItemRows = (xeroInvoice.lineItems ?? []).map((item) => ({
      item_code: item.itemCode,
      description: item.description,
      quantity: item.quantity,
      unit_amount: item.unitAmount,
      discount_rate: item.discountRate,
      line_amount: item.lineAmount,
      account_code: item.accountCode,
      tax_type: item.taxType,
      tax_amount: item.taxAmount,
    }));

    const existing = await Invoice.findOne({ where: { xero_invoice_id: xeroInvoice.invoiceID } });

    if (existing) {
      await existing.update(invoiceFields);
      await InvoiceItem.destroy({ where: { invoice_id: existing.id } });
      if (lineItemRows.length > 0) {
        await InvoiceItem.bulkCreate(lineItemRows.map((r) => ({ ...r, invoice_id: existing.id })));
      }
      console.log(`[webhook] invoice ${xeroInvoice.invoiceID} updated in DB`);
    } else {
      const dbInvoice = await Invoice.create({ ...invoiceFields, xero_invoice_id: xeroInvoice.invoiceID });
      if (lineItemRows.length > 0) {
        await InvoiceItem.bulkCreate(lineItemRows.map((r) => ({ ...r, invoice_id: dbInvoice.id })));
      }
      console.log(`[webhook] invoice ${xeroInvoice.invoiceID} created in DB`);
    }
  } catch (error) {
    console.error('[webhook] handleInvoiceWebhook error:', error);
  }
}

const handleContactWebhook = async (event) => {
  try {
    console.log('[webhook] event:', event);
    const xeroContact = await xeroWorker.fetchContact(event.resourceId);
    console.log('[webhook] contact:', xeroContact);

    const dbContact = await Contact.findOne({ where: { xero_contact_id: xeroContact.contactID } });

    const contactFields = {
      xero_contact_id: xeroContact.contactID,
      name: xeroContact.name,
      first_name: xeroContact.firstName,
      last_name: xeroContact.lastName,
      email: xeroContact.emailAddress,
    };

    if (dbContact) {
      await dbContact.update(contactFields);
      console.log(`[webhook] contact ${xeroContact.contactID} updated in DB`);
    } else {
      await Contact.create(contactFields);
      console.log(`[webhook] contact ${xeroContact.contactID} created in DB`);
    }
  } catch (error) {
    console.error('[webhook] handleContactWebhook error:', error);
  }
}

module.exports = { handleWebhook };
