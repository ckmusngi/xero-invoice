import { useState } from 'react'

const STATUS_COLORS = {
  DRAFT:              { color: '#6b6375', bg: 'rgba(107,99,117,0.12)' },
  PAID:               { color: '#16a34a', bg: 'rgba(22,163,74,0.12)' },
  AUTHORISED:         { color: '#d97706', bg: 'rgba(217,119,6,0.12)' },
  VOIDED:             { color: '#6b6375', bg: 'rgba(107,99,117,0.12)' },
}

function total(lineItems) {
  return (lineItems ?? []).reduce((s, li) => s + parseFloat(li.quantity) * parseFloat(li.unit_amount) + parseFloat(li.tax_amount ?? 0), 0).toFixed(2)
}

export function InvoiceTable({ invoices, onEdit }) {
  const [expanded, setExpanded] = useState(null)

  const toggle = (id) => setExpanded(prev => (prev === id ? null : id))

  return (
    <div className="table-wrapper">
      <table className="invoice-table">
        <thead>
          <tr>
            <th className="col-expand" />
            <th>Invoice #</th>
            <th>Ref #</th>
            <th>Contact</th>
            <th>Date</th>
            <th>Due Date</th>
            <th>Status</th>
            <th className="col-amount">Total</th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {invoices.length === 0 && (
            <tr>
              <td colSpan={8} className="empty-state">No invoices yet. Create one to get started.</td>
            </tr>
          )}
          {invoices.map(inv => {
            const isOpen = expanded === inv.id
            const sc = STATUS_COLORS[inv.status] ?? { color: '#6b6375', bg: 'rgba(107,99,117,0.12)' }
            return (
              <>
                <tr key={inv.id} className={`invoice-row${isOpen ? ' expanded' : ''}`}>
                  <td className="col-expand">
                    <button className="expand-btn" onClick={() => toggle(inv.id)} aria-label="Toggle line items">
                      <span className={`chevron${isOpen ? ' open' : ''}`}>▸</span>
                    </button>
                  </td>
                  <td className="inv-number">{inv.invoice_number}</td>
                  <td>{inv.reference}</td>
                  <td>{inv.contact?.name}</td>
                  <td>{inv.issue_date}</td>
                  <td>{inv.due_date}</td>
                  <td>
                    <span className="status-badge" style={{ color: sc.color, background: sc.bg }}>
                      {inv.amount_paid > 0 && inv.amount_paid < inv.total_amount ? 'PARTIALLY PAID' : inv.status == 'AUTHORISED' ? 'AWAITING PAYMENT' : inv.status == 'SUBMITTED' ? 'AWAITING APPROVAL' : inv.status}
                    </span>
                  </td>
                  <td className="col-amount">${total(inv.items)}</td>
                  <td className="col-actions">
                    <button className="action-btn edit-btn" onClick={() => onEdit(inv)} hidden={inv.amount_paid > 0}>Edit</button>
                  </td>
                </tr>
                {isOpen && (
                  <tr key={`${inv.id}-items`} className="line-items-row">
                    <td colSpan={8}>
                      <div className="line-items-container">
                        <table className="line-items-table">
                          <thead>
                            <tr>
                              <th>Item Code</th>
                              <th>Description</th>
                              <th className="col-amount">Account Code</th>
                              <th className="col-amount">Qty</th>
                              <th className="col-amount">Unit Price</th>
                              <th className="col-amount">Tax Amount</th>
                              <th className="col-amount">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(inv.items ?? []).map((li, i) => (
                              <tr key={i}>
                                <td>{li.item_code}</td>
                                <td>{li.description}</td>
                                <td className="col-amount">{li.account_code}</td>
                                <td className="col-amount">{li.quantity}</td>
                                <td className="col-amount">${parseFloat(li.unit_amount).toFixed(2)}</td>
                                <td className="col-amount">{li.tax_amount}</td>
                                <td className="col-amount">${(parseFloat(li.quantity) * parseFloat(li.unit_amount) + parseFloat(li.tax_amount ?? 0)).toFixed(2)}</td>
                              </tr>
                            ))}
                            <tr className="line-items-total">
                              <td colSpan={6}>Total</td>
                              <td className="col-amount">${total(inv.items)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
