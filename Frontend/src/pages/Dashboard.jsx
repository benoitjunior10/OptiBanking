import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { Link } from 'react-router-dom';

function Dashboard() {
    const { user, refreshUser } = useUser();
    const [accounts, setAccounts] = useState([]);
    const [requests, setRequests] = useState([]);

    const [isCancelling, setIsCancelling] = useState(null);

    useEffect(() => {
        refreshUser();
    }, []); 

     useEffect(() => {
        if (user) {
            setAccounts(user.accounts || []);
            setRequests((user.withdrawal_requests || []).filter(
                req => req.status === 'pending' || req.status === 'approved'
            ));
        }
    }, [user]); 

    const handleCancelRequest = (id) => {
        if (window.confirm("Voulez-vous vraiment annuler cette demande ?")) {
            setIsCancelling(id); 

            fetch(`/api/requests/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'cancelled' }) 
            })
            .then(r => {
                if (r.ok) {
                    refreshUser();
                } else {
                    r.json().then(err => alert(`Erreur: ${err.errors[0] || "Impossible d'annuler"}`));
                }
            })
            .catch(() => alert("Erreur réseau lors de l'annulation."))
            .finally(() => setIsCancelling(null));
        }
    };

    return (
        <div>
            <h1>Tableau de bord de {user?.full_name}</h1>
            
            <h2>Mes Comptes</h2>
            {accounts.length === 0 ? (
                <p>Vous n'avez aucun compte lié.</p>
            ) : (
                <div className="account-cards-container">
                    {accounts.map(acc => (
                        <div key={acc.id} className="account-card">
                            <div className="card-header">
                                <h3>{acc.bank_name}</h3>
                            </div>
                            <p className="card-account-number">{acc.account_number}</p>
                            <p className="card-balance">{acc.balance.toFixed(2)} Gdes</p>
                        </div>
                    ))}
                </div>
            )}

            <h2>
                Mes Demandes Actives
                <Link to="/new-request" className="button button-primary" style={{float: 'right', fontSize: '0.9rem', padding: '0.6rem 1rem'}}>
                    Nouvelle demande
                </Link>
            </h2>
            
            {requests.length === 0 ? (
                <p>Vous n'avez aucune demande active.</p>
            ) : (
                <table className="requests-table">
                    <thead>
                        <tr>
                            <th>Montant</th>
                            <th>Compte</th>
                            <th>Date</th>
                            <th>Statut</th>
                            <th>Détails (Code)</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {requests.map(req => (
                            <tr key={req.id}>
                                <td><strong>{req.amount.toFixed(2)} Gdes</strong></td>
                                <td>
                                    <span className="table-cell-account-bank">{req.bank_name}</span>
                                    <span className="table-cell-account-number">{req.account_number}</span>
                                </td>
                                <td>{new Date(req.request_time).toLocaleDateString()}</td>
                                <td>
                                    <span className={`status-badge status-${req.status}`}>
                                        {req.status}
                                    </span>
                                </td>
                                <td className="table-cell-pickup-code">
                                    {req.status === 'approved' ? req.pickup_code : '---'}
                                </td>
                                <td>
                                    {req.status === 'pending' && (
                                        <button 
                                            className="button-cancel-link"
                                            onClick={() => handleCancelRequest(req.id)}
                                            disabled={isCancelling === req.id}
                                        >
                                            {isCancelling === req.id ? "Annulation..." : "Annuler"}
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

export default Dashboard;