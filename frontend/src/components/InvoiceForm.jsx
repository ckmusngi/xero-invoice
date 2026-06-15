/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'

const EMPTY_LINE = { itemCode: '', description: '', accountCode: '', quantity: 1, unitAmount: 0, taxAmount: 0, lineAmount: 0 }
const EMPTY_FORM = {
  invoiceNumber: '',
  contactId: '',
  date: '',
  dueDate: '',
  status: 'AUTHORISED',
  reference: '',
  lineItems: [{ ...EMPTY_LINE }],
}

const ACCOUNT_CODES = [
  {
    Code: "200",
    Name: "Sales"
  },
  {
    Code: "260",
    Name: "Other Revenue"
  },
  {
    Code: "270",
    Name: "Interest Income"
  }
];

export function InvoiceForm({ invoice, contacts, onSave, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM)

  useEffect(() => {
    if (invoice) {
      setForm({
        invoiceNumber: invoice.invoice_number ?? '',
        contactId: invoice.contact?.xero_contact_id ?? '',
        date: invoice.issue_date ?? '',
        dueDate: invoice.due_date ?? '',
        status: invoice.status ?? 'SUBMITTED',
        reference: invoice.reference ?? '',
        lineItems: (invoice.items ?? []).map(li => ({
          itemCode: li.item_code ?? '',
          description: li.description ?? '',
          accountCode: li.account_code ?? '',
          quantity: Number(li.quantity ?? 1),
          unitAmount: Number(li.unit_amount ?? 0),
          taxAmount: Number(li.tax_amount ?? 0),
          lineAmount: Number(li.line_amount ?? 0),
        })),
      })
    } else {
      setForm({ ...EMPTY_FORM, lineItems: [{ ...EMPTY_LINE }] })
    }
  }, [invoice])

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }))

  const setLine = (i, field, value) =>
    setForm(f => {
      const items = [...f.lineItems]
      const updated = { ...items[i], [field]: (field === 'description' || field === 'itemCode') ? value : Number(value) }
      updated.lineAmount = updated.quantity * updated.unitAmount
      items[i] = updated
      return { ...f, lineItems: items }
    })

  const addLine = () =>
    setForm(f => ({ ...f, lineItems: [...f.lineItems, { ...EMPTY_LINE }] }))

  const removeLine = (i) =>
    setForm(f => ({ ...f, lineItems: f.lineItems.filter((_, idx) => idx !== i) }))

  const runningTotal = form.lineItems
    .reduce((s, li) => s + Number(li.quantity) * Number(li.unitAmount) + Number(li.taxAmount), 0)
    .toFixed(2)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(form)
  }

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{invoice ? 'Edit Invoice' : 'New Invoice'}</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="invoice-form">
          <div className="form-grid">
            <label className="form-field">
              <span>Invoice #</span>
              <input
                value={form.invoiceNumber}
                onChange={e => set('invoiceNumber', e.target.value)}
                placeholder="INV-001"
                required
              />
            </label>
            <label className="form-field">
              <span>REF #</span>
              <input
                value={form.reference}
                onChange={e => set('reference', e.target.value)}
                placeholder="REF#"
                required
              />
            </label>
            <label className="form-field">
              <span>Contact</span>
              <select
                value={form.contactId}
                onChange={(e) => set('contactId', e.target.value)}
                required
              >
                <option value="">Select contact</option>

                {contacts.map((contact) => (
                  <option
                    key={contact.id}
                    value={contact.xero_contact_id}
                  >
                    {contact.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Date</span>
              <input
                type="date"
                value={form.date}
                onChange={e => set('date', e.target.value)}
                required
              />
            </label>
            <label className="form-field">
              <span>Due Date</span>
              <input
                type="date"
                value={form.dueDate}
                onChange={e => set('dueDate', e.target.value)}
                required
              />
            </label>
            <label className="form-field">
              <span>Status</span>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option>DRAFT</option>
                <option>SUBMITTED</option>
                <option>AUTHORISED</option>
              </select>
            </label>
          </div>

          <div className="line-items-section">
            <h3>Line Items</h3>
            <table className="line-items-table form-items-table">
              <thead>
                <tr>
                  <th className="col-item-code">Item Code</th>
                  <th>Description</th>
                  <th className="col-account">Account Code</th>
                  <th className="col-qty">Qty</th>
                  <th className="col-price">Unit Amount</th>
                  <th className="col-narrow">Tax Amount</th>
                  <th className="col-narrow">Amount</th>
                  <th className="col-remove" />
                </tr>
              </thead>
              <tbody>
                {form.lineItems.map((li, i) => (
                  <tr key={i}>
                    <td>
                      <input
                        value={li.itemCode}
                        onChange={e => setLine(i, 'itemCode', e.target.value)}
                        placeholder="Item Code"
                      />
                    </td>
                    <td>
                      <input
                        value={li.description}
                        onChange={e => setLine(i, 'description', e.target.value)}
                        placeholder="Description"
                        required={li.itemCode.length <= 0}
                      />
                    </td>
                    <td>
                      <select
                        value={li.accountCode}
                        onChange={(e) => setLine(i, 'accountCode', e.target.value)}
                        required
                      >
                        <option value="">Select</option>

                        {ACCOUNT_CODES.map((account) => (
                          <option
                            key={account.Code}
                            value={account.Code}
                          >
                            {account.Code} - {account.Name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        value={li.quantity}
                        onChange={e => setLine(i, 'quantity', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={li.unitAmount}
                        onChange={e => setLine(i, 'unitAmount', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max={Number(li.quantity) * Number(li.unitAmount)}
                        step="0.01"
                        value={li.taxAmount}
                        onChange={e => setLine(i, 'taxAmount', e.target.value)}
                      />
                    </td>
                    <td className="col-amount line-amount">
                      ${(Number(li.quantity) * Number(li.unitAmount) + Number(li.taxAmount)).toFixed(2)}
                    </td>
                    <td className="col-remove">
                      {form.lineItems.length > 1 && (
                        <button
                          type="button"
                          className="remove-line-btn"
                          onClick={() => removeLine(i)}
                          aria-label="Remove line"
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="add-line-btn" onClick={addLine}>
              + Add Line
            </button>
          </div>

          <div className="form-footer">
            <div className="running-total">
              Total: <strong>${runningTotal}</strong>
            </div>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                {invoice ? 'Update Invoice' : 'Create Invoice'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
