'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('invoices', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
      },
      xero_invoice_id: {
        type: Sequelize.STRING(50),
        allowNull: true,
        unique: true,
      },
      invoice_number: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      contact_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'contacts',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      status: {
        type: Sequelize.ENUM('DRAFT', 'SUBMITTED', 'AUTHORISED', 'PAID'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      type: {
        type: Sequelize.ENUM('ACCREC', 'ACCPAY'),
        allowNull: false,
        defaultValue: 'ACCREC',
        comment: 'ACCREC = accounts receivable, ACCPAY = accounts payable',
      },
      issue_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      reference: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      total_amount: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0.0000,
      },
      amount_paid: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0.0000,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('invoices');
  },
};
