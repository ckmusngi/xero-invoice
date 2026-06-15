'use strict';

const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Contact extends Model {
    static associate(models) {
      Contact.hasMany(models.Invoice, { foreignKey: 'contact_id', as: 'invoices' });
    }
  }

  Contact.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      xero_contact_id: {
        type: DataTypes.STRING(50),
        allowNull: true,
        unique: true,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      first_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      last_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      }
    },
    {
      sequelize,
      modelName: 'Contact',
      tableName: 'contacts',
    }
  );

  return Contact;
};
