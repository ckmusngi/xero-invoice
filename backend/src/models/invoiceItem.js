'use strict';

const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class InvoiceItem extends Model {
    static associate(models) {
      InvoiceItem.belongsTo(models.Invoice, { foreignKey: 'invoice_id', as: 'invoice' });
    }
  }

  InvoiceItem.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      invoice_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      item_code: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      quantity: {
        type: DataTypes.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 1.0,
      },
      unit_amount: {
        type: DataTypes.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0.0,
      },
      discount_rate: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      line_amount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0.0,
      },
      account_code: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      tax_type: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      tax_amount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0.0,
      }
    },
    {
      sequelize,
      modelName: 'InvoiceItem',
      tableName: 'invoice_items',
    }
  );

  return InvoiceItem;
};
