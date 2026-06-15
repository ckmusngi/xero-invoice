// import { useState } from 'react'

export function ContactTable({ contacts, onEdit }) {
    return (
        <div className="table-wrapper">
            <table className="contact-table">
                <thead>
                    <tr>
                        <th className="col-expand" />
                        <th>Name</th>
                        <th>First Name</th>
                        <th>Last Name</th>
                        <th>Email</th>
                        <th className="col-actions">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {contacts.map(contact => (
                        <tr key={contact.id}>
                            <td className="col-expand" />
                            <td>{contact.name}</td>
                            <td>{contact.first_name}</td>
                            <td>{contact.last_name}</td>
                            <td>{contact.email}</td>
                            <td className="col-actions">
                                <button className="action-btn edit-btn" onClick={() => onEdit(contact)}>Edit</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )   
}