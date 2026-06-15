'use strict';

const { Contact } = require('../models');
const xero = require('../workers/xero');
const xeroWorker = require('../workers/xero');

const getContacts = async (req, res) => {
  const contacts = await Contact.findAll({ order: [['name', 'ASC']] });
  res.json({
    message: 'Contacts fetched successfully',
    data: contacts,
  });
};

const createContact = async (req, res) => {
  /** CHECK IF THE CONTACT IS EXISTING IN DB USING EMAIL */
  const existingContact = await Contact.findOne({ where: { email: req.body.email, name: req.body.name } });
  if (existingContact) return res.status(400).json({ message: 'Contact already exists' });

  /** FORMAT REQUEST BODY */
  let formattedContact = {
    name: req.body.name,
    first_name: req.body.first_name,
    last_name: req.body.last_name,
    email: req.body.email,
  };

  /** CREATE CONTACT IN XERO */
  try {
    const xeroContact = await xeroWorker.createContact(formattedContact);
    formattedContact.xero_contact_id = xeroContact.contactID ?? null;
    const contact = await Contact.create(formattedContact);
    return res.status(201).json({
      message: 'Contact created successfully',
      data: contact,
    });
  } catch (error) {
    const parseError = JSON.parse(error);
    const message =
      parseError?.response?.body?.Elements?.[0]?.ValidationErrors?.[0]?.Message ||
      parseError.message ||
      "Something went wrong";

    return res.status(error?.response?.status || 500).json({
      message,
      data: null,
    });
  }
};

const updateContact = async (req, res) => {
  const contact = await Contact.findByPk(req.params.id);
  if (!contact) return res.status(404).json({ message: 'Contact not found' });

  console.log('contact', contact.first_name);

  let formattedContact = {
    name: req.body.name,
    first_name: req.body.first_name,
    last_name: req.body.last_name,
    email: req.body.email,
  };

  try {
    if (!contact.xero_contact_id) {
      const xeroContact = await xeroWorker.createContact(formattedContact)
      formattedContact.xero_contact_id = xeroContact.contactID || null
    } else {
      await xeroWorker.updateContact(contact.xero_contact_id,formattedContact)
    }

    await contact.update(formattedContact);
    return res.status(200).json({
      message: "Contact synced successfully",
      data: contact,
    });
  } catch (error) {
    const parsedError = JSON.parse(error)
    const message =
      parsedError?.response?.body?.Elements?.[0]?.ValidationErrors?.[0]?.Message ||
      parsedError.message ||
      "Something went wrong";

    return res.status(error?.response?.status || 500).json({
      message,
      data: null,
    });
  }
};

module.exports = { getContacts, createContact, updateContact };
