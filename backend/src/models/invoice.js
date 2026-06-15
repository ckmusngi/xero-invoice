'use strict';

const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Invoice extends Model {
    static associate(models) {
      Invoice.belongsTo(models.Contact, { foreignKey: 'contact_id', as: 'contact' });
      Invoice.hasMany(models.InvoiceItem, { foreignKey: 'invoice_id', as: 'items', onDelete: 'CASCADE' });
    }
  }

  Invoice.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      xero_invoice_id: {
        type: DataTypes.STRING(50),
        allowNull: true,
        unique: true,
      },
      invoice_number: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      contact_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('DRAFT', 'SUBMITTED', 'AUTHORISED', 'PAID'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      type: {
        type: DataTypes.ENUM('ACCREC', 'ACCPAY'),
        allowNull: false,
        defaultValue: 'ACCREC',
      },
      issue_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      due_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      reference: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      total_amount: {
        type: DataTypes.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0.0,
      },
      amount_paid: {
        type: DataTypes.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0.0,
      },
    },
    {
      sequelize,
      modelName: 'Invoice',
      tableName: 'invoices',
    }
  );

  return Invoice;
};
