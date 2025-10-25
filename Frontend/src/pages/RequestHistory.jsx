import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';

function RequestHistory() {
    const { user } = useUser();
    const [history, setHistory] = useState([]);

    useEffect(() => {
        if (user?.withdrawal_requests) {
            const oldRequests = user.withdrawal_requests.filter(
                req => req.status === 'rejected' || req.status === 'completed' || req.status === 'cancelled'
            );
            // Trier par date, du plus récent au plus ancien
            oldRequests.sort((a, b) => new Date(b.request_time) - new Date(a.request_time));
            setHistory(oldRequests);
        }
    }, [user]);

    const handleDeleteRequest = (id) => {
        if (window.confirm("Voulez-vous vraiment supprimer cette demande de votre historique ? L'action est irréversible.")) {
            fetch(`/api/requests/${id}`, {
                method: 'DELETE'
            })
            .then(r => {
                if (r.ok) {
                    setHistory(currentHistory => currentHistory.filter(req => req.id !== id));
                } else {
                    alert("Erreur : Impossible de supprimer la demande.");
                }
            })
            .catch(() => alert("Erreur réseau."));
        }
    };

    return (
        <div>
            <h1>Historique des Demandes</h1>
            {history.length === 0 ? (
                <p>Vous n'avez aucune demande passée dans votre historique.</p>
            ) : (
                <table className="requests-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Détails</th>
                            <th>Montant</th>
                            <th>Statut</th>
                            <th>Raison (si rejet)</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history.map(req => (
                            <tr key={req.id}>
                                <td>{new Date(req.request_time).toLocaleDateString()}</td>
                                <td>
                                    <span className="table-cell-account-bank">{req.bank_name}</span>
                                    <span className="table-cell-account-number">{req.account_number}</span>
                                </td>
                                <td><strong>{req.amount.toFixed(2)} Gdes</strong></td>
                                <td>
                                    <span className={`status-badge status-${req.status}`}>
                                        {req.status}
                                    </span>
                                </td>
                                <td className="table-cell-rejection-reason">
                                    {req.status === 'rejected' && req.rejection_reason ? req.rejection_reason : '---'}
                                </td>
                                <td>
                                    {(req.status === 'cancelled' || req.status === 'rejected' || req.status === 'completed') && (
                                        <button 
                                            className="button-delete-link"
                                            onClick={() => handleDeleteRequest(req.id)}
                                        >
                                            Supprimer
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default RequestHistory;