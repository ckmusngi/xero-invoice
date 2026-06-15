import { useState } from 'react'
import { InvoiceTable } from './components/InvoiceTable'
import { InvoiceForm } from './components/InvoiceForm'
import './App.css'
import { ContactTable } from './components/ContactTable'
import { ContactForm } from './components/ContactForm'
import api from './api'
import { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'

function App() {
  /** FOR INVOICE */
  const [invoices, setInvoices] = useState([])
  const [editingInvoice, setEditingInvoice] = useState(null)
  const [formOpen, setFormOpen] = useState(false)

  /** FOR CONTACT */
  const [contacts, setContacts] = useState([])
  const [editingContact, setEditingContact] = useState(null)
  const [contactFormOpen, setContactFormOpen] = useState(false)

  const openCreate = () => {
    setEditingInvoice(null)
    setFormOpen(true)
  }

  const openEdit = (inv) => {
    setEditingInvoice({
      ...inv,
      invoiceNumber: inv.invoice_number,
      date: inv.issue_date,
      dueDate: inv.due_date,
      xero_contact_id: inv.contact?.xero_contact_id,
      lineItems: (inv.items ?? []).map(item => ({
        description: item.description,
        accountCode: item.account_code,
        quantity: item.quantity,
        unitAmount: item.unit_amount,
        taxAmount: item.tax_amount,
        lineAmount: item.line_amount,
      }))
    })
    setFormOpen(true)
  }

  const openContactCreate = () => {
    setEditingContact(null)
    setContactFormOpen(true)
  }

  const openContactEdit = (contact) => {
    setEditingContact(contact)
    setContactFormOpen(true)
  }

  const handleContactSave = async (form) => {
    try {
      if (editingContact) {
        const { data } = await api.put(`/api/contacts/${editingContact.id}`, form)
        setContacts(prev => prev.map(c => (c.id === editingContact.id ? data.data : c)))
      } else {
        const { data } = await api.post('/api/contacts/', form)
        setContacts(prev => [...prev, data.data])
      }
      setContactFormOpen(false)
    } catch (err) {
      console.error('Failed to save contact:', err)
    }
  }

  const handleSave = async (form) => {
    try {
      if (editingInvoice) {
        const { data } = await api.put(`/api/invoices/${editingInvoice.id}`, form)
        setInvoices(prev => prev.map(i => (i.id === editingInvoice.id ? data.data : i)))
      } else {
        const { data } = await api.post('/api/invoices/', form)
        console.log('saved', data.data);
        setInvoices(prev => [...prev, data.data])
      }

      console.log(form);
      setFormOpen(false)
    } catch (error) {
      console.log('Failed to save invoice:', error)
    }
  }

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const { data } = await api.get('/api/contacts')
        setContacts(data.data)
      } catch (err) {
        console.error('Failed to fetch contacts:', err)
      }
    }
  
    const fetchInvoices = async () => {
      try {
        const { data } = await api.get('/api/invoices')
        console.log(data)
        setInvoices(data.data)
      } catch (err) {
        console.error('Failed to fetch invoices:', err)
      }
    }
    
    fetchInvoices()
    fetchContacts()
  }, [])

  return (
    <div className="page">
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">{invoices.length} invoice{invoices.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ New Invoice</button>
      </div>

      <InvoiceTable invoices={invoices} onEdit={openEdit}/>

      {formOpen && (
        <InvoiceForm
          invoice={editingInvoice}
          contacts={contacts}
          onSave={handleSave}
          onClose={() => setFormOpen(false)}
        />
      )}

      <div className="section-header">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-subtitle">{contacts.length} contact{contacts.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn-primary" onClick={openContactCreate}>+ New Contact</button>
      </div>
      <ContactTable contacts={contacts} onEdit={openContactEdit} />

      {contactFormOpen && (
        <ContactForm
          contact={editingContact}
          onSave={handleContactSave}
          onClose={() => setContactFormOpen(false)}
        />
      )}      
    </div>
  )
}

export default App
