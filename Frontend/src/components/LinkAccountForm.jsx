import React, { useState, useEffect } from 'react';

function LinkAccountForm({ onAccountLinked }) {
    const [banks, setBanks] = useState([]);
    const [selectedBankId, setSelectedBankId] = useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [errors, setErrors] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        fetch("/api/banks")
            .then(r => r.ok ? r.json() : Promise.reject())
            .then(banksData => {
                setBanks(banksData);
                if (banksData.length > 0) {
                    setSelectedBankId(banksData[0].id);
                }
            })
            .catch(err => setErrors(["Impossible de charger la liste des banques."]));
    }, []);

    const handleLinkAccount = (e) => {
        e.preventDefault();
        setErrors([]);
        setIsLoading(true);

        fetch("/api/accounts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                bank_id: parseInt(selectedBankId),
                account_number: accountNumber
            })
        })
        .then(r => {
            if (r.ok) {
                onAccountLinked(); 
            } else {
                r.json().then(err => setErrors(err.errors || ["Erreur"]));
            }
        })
        .finally(() => setIsLoading(false));
    };

    return (
        <div className="form-container">
            <h2>Lier un Compte Bancaire</h2>
            <p>Vous n'avez aucun compte. Veuillez en lier un pour pouvoir faire une demande.</p>
            
            {errors.length > 0 && (
                <div className="error-box">
                    {errors.map((err, idx) => <p key={idx}>{err}</p>)}
                </div>
            )}

            <form onSubmit={handleLinkAccount} style={{marginTop: '1.5rem'}}>
                <label>Banque</label>
                <select value={selectedBankId} onChange={e => setSelectedBankId(e.target.value)} disabled={banks.length === 0}>
                    {banks.length === 0 ? (
                         <option>Chargement...</option>
                    ) : (
                        banks.map(bank => (
                            <option key={bank.id} value={bank.id}>
                                {bank.name}
                            </option>
                        ))
                    )}
                </select>

                <label>Numéro de Compte</label>
                <input 
                    type="text" 
                    value={accountNumber} 
                    onChange={e => setAccountNumber(e.target.value)}
                    placeholder="Ex: 001-123456-001"
                    required 
                />

                <button type="submit" className="button button-primary full-width" disabled={isLoading || banks.length === 0}>
                    {isLoading ? "Liaison en cours..." : "Lier le compte"}
                </button>
            </form>
        </div>
    );
}

export default LinkAccountForm;