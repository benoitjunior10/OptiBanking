import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useNavigate } from 'react-router-dom';
import LinkAccountForm from '../components/LinkAccountForm';

function NewRequestPage() {
    const { user, refreshUser } = useUser();
    const navigate = useNavigate();
    
    const [accountId, setAccountId] = useState(user?.accounts?.[0]?.id || "");
    const [amount, setAmount] = useState("");
    const [errors, setErrors] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
         if (user?.accounts?.length > 0 && !accountId) {
            setAccountId(user.accounts[0].id);
        }
    }, [user?.accounts, accountId]);


    const handleSubmit = (e) => {
        e.preventDefault();
        setErrors([]);
        setIsLoading(true);

        fetch("/api/requests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                amount: parseFloat(amount),
                account_id: parseInt(accountId)
            })
        })
        .then(r => {
            if (r.ok) {
                r.json().then(() => {
                    refreshUser(); 
                    navigate('/dashboard'); 
                });
            } else {
                r.json().then(err => setErrors(err.errors || ["Erreur"]));
            }
        })
        .finally(() => setIsLoading(false));
    };
    
    if (!user) {
        return <div className="loading-screen">Chargement...</div>;
    }

    if (!user.accounts || user.accounts.length === 0) {
        return <LinkAccountForm onAccountLinked={refreshUser} />;
    }

    return (
        <div className="form-container">
            <h2>Nouvelle Demande de Retrait</h2>

            {errors.length > 0 && (
                <div className="error-box">
                    {errors.map((err, idx) => <p key={idx}>{err}</p>)}
                </div>
            )}
            
            <form onSubmit={handleSubmit} style={{marginTop: '1.5rem'}}>
                <label>Compte Bancaire</label>
                <select value={accountId} onChange={e => setAccountId(e.target.value)}>
                    {user.accounts.map(acc => (
                        <option key={acc.id} value={acc.id}>
                            {acc.bank_name} - {acc.account_number} (Solde: {acc.balance.toFixed(2)} Gdes)
                        </option>
                    ))}
                </select>

                <label>Montant (Gdes)</label>
                <input 
                    type="number" 
                    value={amount} 
                    onChange={e => setAmount(e.target.value)}
                    placeholder="Ex: 5000"
                    required 
                />

                <button type="submit" className="button button-primary full-width" disabled={isLoading}>
                    {isLoading ? "Envoi en cours..." : "Soumettre la demande"}
                </button>
            </form>
        </div>
    );
}

export default NewRequestPage;