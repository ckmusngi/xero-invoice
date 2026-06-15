/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'

const EMPTY_FORM = {
    name: '',
    first_name: '',
    last_name: '',
    email: '',
}

export function ContactForm({ contact, onSave, onClose }) {
    const [form, setForm] = useState(EMPTY_FORM)

    useEffect(() => {
        setForm(contact ?? EMPTY_FORM)
    }, [contact])

    const set = (field, value) => setForm(f => ({ ...f, [field]: value }))

    const handleOverlayClick = (e) => {
        if (e.target === e.currentTarget) onClose()
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        onSave(form)
    }

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="modal" style={{ maxWidth: 480 }}>
                <div className="modal-header">
                    <h2>{contact ? 'Edit Contact' : 'Create Contact'}</h2>
                    <button className="close-btn" type="button" onClick={onClose} aria-label="Close">✕</button>
                </div>
                <form className="invoice-form" onSubmit={handleSubmit}>
                    <div className="form-grid">
                        <label className="form-field">
                            Name
                            <input
                                type="text"
                                placeholder="e.g. Acme Corp"
                                value={form.name}
                                onChange={e => set('name', e.target.value)}
                                required
                            />
                        </label>
                        <label className="form-field">
                            Email
                            <input
                                type="email"
                                placeholder="email@example.com"
                                value={form.email}
                                onChange={e => set('email', e.target.value)}
                            />
                        </label>
                        <label className="form-field">
                            First Name
                            <input
                                type="text"
                                placeholder="John"
                                value={form.first_name}
                                onChange={e => set('first_name', e.target.value)}
                            />
                        </label>
                        <label className="form-field">
                            Last Name
                            <input
                                type="text"
                                placeholder="Doe"
                                value={form.last_name}
                                onChange={e => set('last_name', e.target.value)}
                            />
                        </label>
                    </div>
                    <div className="form-footer">
                        <div />
                        <div className="form-actions">
                            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
                            <button type="submit" className="btn-primary">
                                {contact ? 'Save Changes' : 'Create Contact'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    )
}
