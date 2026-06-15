'use strict';

const { XeroClient } = require('xero-node');
const { Invoice, InvoiceItem, Contact } = require('../models');
const xeroWorker = require('../workers/xero');
const db = require('../models');

const createInvoice = async (req, res) => {
  try {
    const invoiceData = req.body;
    const lineItemDatas = invoiceData.lineItems;

    if (!invoiceData.invoiceNumber) {
      throw new Error('Invoice number is required');
    }

    if (!invoiceData.dueDate) {
      throw new Error('Due date is required');
    }

    if (!invoiceData.contactId) {
      throw new Error('Contact ID is required');
    }

    if (invoiceData.taxAmount < invoiceData.lineAmount) {
      throw new Error('Tax amount cannot be greater than line amount');
    }

    const xeroInvoice = await xeroWorker.createInvoice(invoiceData, lineItemDatas);

    if (xeroInvoice) {
      /** GET CONTACT ID FROM CONTACT TABLE */
      const dbContact = await Contact.findOne({xero_contact_id: xeroInvoice.contact.contactID});
  
      let dbInvoice = await Invoice.create({
        ...invoiceData,
        contact_id: dbContact.id ?? null,
        issue_date: xeroInvoice.date,
        invoice_number: xeroInvoice.invoiceNumber,
        reference: xeroInvoice.reference,
        status: xeroInvoice.status,
        type: xeroInvoice.type,
        due_date: xeroInvoice.dueDate,
        total_amount: xeroInvoice.total ?? 0,
        total_paid: xeroInvoice.amountPaid ?? 0,
        xero_invoice_id: xeroInvoice.invoiceID
      })

      /** CREATE INVOICE ITEMS */

      if (xeroInvoice.lineItems.length > 0) {
        /** FORMAT LINE ITEMS FOR DB */
        const rows = xeroInvoice.lineItems.map((item, index) => ({
          ...item,
          invoice_id: dbInvoice.id,
          item_code: item.itemCode,
          unit_amount: item.unitAmount,
          line_amount: item.lineAmount,
          account_code: item.accountCode,
          tax_amount: item.taxAmount,
          tax_type: item.taxType,
        }));
        await InvoiceItem.bulkCreate(rows);
      }

      dbInvoice.dataValues.items = await InvoiceItem.findAll({ where: { invoice_id: dbInvoice.id } })
      dbInvoice.dataValues.contact = dbContact
      return res.status(201).json({
        message: 'Invoice created successfully',
        data: dbInvoice,
      });
    }

    res.status(201).json(result);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id);
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

    const invoiceData = req.body;
    const lineItemDatas = invoiceData.lineItems;

    if (!invoiceData.invoiceNumber) {
      throw new Error('Invoice number is required');
    }

    if (!invoiceData.dueDate) {
      throw new Error('Due date is required');
    }

    if (!invoiceData.contactId) {
      throw new Error('Contact ID is required');
    }

    if (invoiceData.taxAmount < invoiceData.lineAmount) {
      throw new Error('Tax amount cannot be greater than line amount');
    }

    const xeroInvoice = await xeroWorker.updateInvoice(invoice.xero_invoice_id, invoiceData, lineItemDatas);

    const dbContact = await Contact.findOne({ where: { xero_contact_id: xeroInvoice.contact.contactID } });

    await invoice.update({
      contact_id: dbContact?.id ?? invoice.contact_id,
      invoice_number: xeroInvoice.invoiceNumber,
      reference: xeroInvoice.reference,
      status: xeroInvoice.status,
      type: xeroInvoice.type,
      issue_date: xeroInvoice.date,
      due_date: xeroInvoice.dueDate,
      total_amount: xeroInvoice.total ?? 0,
      amount_paid: xeroInvoice.amountPaid ?? 0,
    });

    await InvoiceItem.destroy({ where: { invoice_id: invoice.id } });
    if (xeroInvoice.lineItems?.length > 0) {
      const rows = xeroInvoice.lineItems.map((item) => ({
        invoice_id: invoice.id,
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
      await InvoiceItem.bulkCreate(rows);
    }

    const result = await Invoice.findByPk(invoice.id, {
      include: [
        { model: Contact, as: 'contact' },
        { model: InvoiceItem, as: 'items' },
      ],
    });

    res.json({ message: 'Invoice updated successfully', data: result });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getInvoices = async (req, res) => {
  const invoices = await Invoice.findAll({
    include: [
      { model: Contact, as: 'contact' },
      { model: InvoiceItem, as: 'items' },
    ],
    order: [['createdAt', 'DESC']],
  });

  res.json({
    message: 'Invoices fetched successfully',
    data: invoices,
  })
}

module.exports = { createInvoice, updateInvoice, getInvoices };
