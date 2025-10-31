import React, { useState, useEffect } from 'react';

function AdminDashboard() {
    const [pendingRequests, setPendingRequests] = useState([]);
    const [approvedRequests, setApprovedRequests] = useState([]); // NOUVEAU
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errors, setErrors] = useState(null);

    // États pour le formulaire d'ajout de Banque (Marque)
    const [bankName, setBankName] = useState("");
    const [isAddingBank, setIsAddingBank] = useState(false);
    const [bankError, setBankError] = useState(null);

    // États pour le formulaire d'ajout de Succursale
    const [banks, setBanks] = useState([]);
    const [branchBankId, setBranchBankId] = useState("");
    const [branchName, setBranchName] = useState("");
    const [branchAddress, setBranchAddress] = useState("");
    const [isAddingBranch, setIsAddingBranch] = useState(false);
    const [branchError, setBranchError] = useState(null);

    const fetchData = () => {
        setIsLoading(true);
        setErrors(null);
        
        const pendingReqsPromise = fetch('/api/admin/requests?status=pending').then(r => r.ok ? r.json() : Promise.reject(r));
        const approvedReqsPromise = fetch('/api/admin/requests?status=approved').then(r => r.ok ? r.json() : Promise.reject(r)); // NOUVEAU
        const usersPromise = fetch('/api/admin/users').then(r => r.ok ? r.json() : Promise.reject(r));
        const banksPromise = fetch('/api/banks').then(r => r.ok ? r.json() : Promise.reject(r));
            
        Promise.all([pendingReqsPromise, approvedReqsPromise, usersPromise, banksPromise]) // Modifié
            .then(([pendingData, approvedData, usersData, banksData]) => { // Modifié
                setPendingRequests(pendingData);
                setApprovedRequests(approvedData); // NOUVEAU
                setUsers(usersData);
                
                setBanks(banksData);
                if (banksData.length > 0) {
                    setBranchBankId(banksData[0].id);
                }
            })
            .catch(err => {
                console.error(err);
                setErrors("Impossible de charger les données admin.");
            })
            .finally(() => setIsLoading(false));
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleProcessRequest = (id, newStatus) => {
        let body = { status: newStatus };

        if (newStatus === 'rejected') {
            const reason = window.prompt("Veuillez entrer la raison du rejet :");
            if (!reason) return;
            body.rejection_reason = reason;
        }
        fetch(`/api/admin/requests/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })
        .then(r => {
            if (r.ok) {
                // Retirer de la liste 'Pending'
                setPendingRequests(prevReqs => prevReqs.filter(req => req.id !== id));
            } else {
                r.json().then(err => alert(`Erreur: ${err.errors[0]}`));
            }
        })
        .catch(err => alert("Erreur réseau."));
    };

    // NOUVELLE FONCTION
    const handleMarkAsCompleted = (id) => {
        if (!window.confirm("Confirmez-vous que le client a bien retiré les fonds ?")) {
            return;
        }

        fetch(`/api/admin/requests/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'completed' })
        })
        .then(r => {
            if (r.ok) {
                // Retirer de la liste 'Approuvées'
                setApprovedRequests(prevReqs => prevReqs.filter(req => req.id !== id));
            } else {
                r.json().then(err => alert(`Erreur: ${err.errors[0]}`));
            }
        })
        .catch(err => alert("Erreur réseau."));
    };


    const handleAddBank = (e) => {
        e.preventDefault();
        setIsAddingBank(true);
        setBankError(null);

        fetch('/api/admin/banks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: bankName })
        })
        .then(r => r.ok ? r.json() : r.json().then(err => Promise.reject(err)))
        .then(newBank => {
            setBankName("");
            alert("Nouvelle société bancaire ajoutée !");
            setBanks(currentBanks => [...currentBanks, newBank]);
            setBranchBankId(newBank.id);
        })
        .catch(err => setBankError(err.errors[0] || "Erreur inconnue"))
        .finally(() => setIsAddingBank(false));
    };

    const handleAddBranch = (e) => {
        e.preventDefault();
        setIsAddingBranch(true);
        setBranchError(null);

        fetch('/api/admin/branches', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                bank_id: parseInt(branchBankId),
                name: branchName,
                address: branchAddress
            })
        })
        .then(r => {
            if (r.ok) {
                setBranchName("");
                setBranchAddress("");
                alert("Nouvelle succursale ajoutée avec succès !");
            } else {
                r.json().then(err => setBranchError(err.errors[0] || "Erreur inconnue"));
            }
        })
        .catch(() => setBranchError("Erreur réseau."))
        .finally(() => setIsAddingBranch(false));
    };


    if (isLoading) {
        return <h1 className="loading-screen">Chargement du tableau de bord admin...</h1>;
    }

    return (
        <div>
            <h1>Tableau de bord Administrateur</h1>
            
            {errors && <div className="error-box">{errors}</div>}

            <div className="admin-grid-layout">
                
                {/* Colonne Principale (Listes) */}
                <div className="admin-main-column">
                    <h2>Demandes de Retrait en Attente</h2>
                    {pendingRequests.length === 0 ? (
                        <p>Aucune demande en attente.</p>
                    ) : (
                        <div className="admin-requests-grid">
                            {pendingRequests.map(req => (
                                <div key={req.id} className="admin-request-card">
                                    <h4>Demande de {req.user.full_name}</h4>
                                    <p><strong>Montant: {req.amount.toFixed(2)} Gdes</strong></p>
                                    <p>Compte: {req.account_number} ({req.bank_name})</p>
                                    <p>Demandé le: {new Date(req.request_time).toLocaleString()}</p>
                                    <div className="admin-actions">
                                        <button 
                                            className="button-approve"
                                            onClick={() => handleProcessRequest(req.id, 'approved')}
                                        >
                                            Approuver
                                        </button>
                                        <button 
                                            className="button-reject"
                                            onClick={() => handleProcessRequest(req.id, 'rejected')}
                                        >
                                            Rejeter
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/*DEMANDES APPROUVEES */}
                    <h2 style={{marginTop: '2rem'}}>Demandes Approuvées (En attente de retrait)</h2>
                    {approvedRequests.length === 0 ? (
                        <p>Aucune demande approuvée en attente de retrait.</p>
                    ) : (
                        <div className="admin-requests-grid">
                            {approvedRequests.map(req => (
                                <div key={req.id} className="admin-request-card">
                                    <h4>Retrait pour {req.user.full_name}</h4>
                                    <p><strong>Code de Retrait: <span className="table-cell-pickup-code">{req.pickup_code}</span></strong></p>
                                    <p><strong>Montant: {req.amount.toFixed(2)} Gdes</strong></p>
                                    <p>Compte: {req.account_number} ({req.bank_name})</p>
                                    <p>Approuvé le: {new Date(req.request_time).toLocaleString()}</p>
                                    <div className="admin-actions">
                                        <button 
                                            className="button-approve" // Style vert
                                            onClick={() => handleMarkAsCompleted(req.id)}
                                        >
                                            Marquer comme Complétée
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    
                    <h2 style={{marginTop: '2rem'}}>Liste des Clients</h2>
                    <div className="user-list">
                        {users.map(user => (
                            <div key={user.id} className="user-list-item">
                                <p><strong>{user.full_name}</strong> ({user.username})</p>
                                <p>Téléphone: {user.phone_number} | Comptes: {user.accounts?.length || 0}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Colonne Laterale (Formulaires) */}
                <div className="admin-sidebar-column">
                    
                    <div className="form-container">
                        <h2>Ajouter une Banque</h2>
                        <p>Étape 1 : Ajoutez la banque (ex: "Unibank").</p>
                        <form onSubmit={handleAddBank}>
                            <label>Nom de la société bancaire</label>
                            <input
                                type="text"
                                value={bankName}
                                onChange={(e) => setBankName(e.target.value)}
                                placeholder="Ex: Banque de la République"
                                required
                            />
                            <button type="submit" className="button button-primary full-width" disabled={isAddingBank}>
                                {isAddingBank ? "Ajout..." : "Ajouter"}
                            </button>
                        </form>
                        {bankError && (
                            <div className="error-box" style={{marginTop: '10px'}}>
                                <p>{bankError}</p>
                            </div>
                        )}
                    </div>

                    
                    <div className="form-container">
                        <h2>Ajouter une Succursale</h2>
                        <p>Étape 2 : Liez une succursale physique à une banque.</p>
                        <form onSubmit={handleAddBranch}>
                            <label>Société Bancaire</label>
                            <select value={branchBankId} onChange={e => setBranchBankId(e.target.value)} disabled={banks.length === 0}>
                                {banks.length === 0 ? (
                                    <option>Créez une société d'abord...</option>
                                ) : (
                                    banks.map(bank => (
                                        <option key={bank.id} value={bank.id}>
                                            {bank.name}
                                        </option>
                                    ))
                                )}
                            </select>

                            <label>Nom de la Succursale</label>
                            <input
                                type="text"
                                value={branchName}
                                onChange={(e) => setBranchName(e.target.value)}
                                placeholder="Ex: Sogebank Champs de Mars"
                                required
                            />
                            
                            <label>Adresse de la Succursale</label>
                            <input
                                type="text"
                                value={branchAddress}
                                onChange={(e) => setBranchAddress(e.target.value)}
                                placeholder="Ex: Champs de Mars"
                                required
                            />

                            <button type="submit" className="button button-primary full-width" disabled={isAddingBranch || banks.length === 0}>
                                {isAddingBranch ? "Ajout..." : "Ajouter la succursale"}
                            </button>
                        </form>
                        {branchError && (
                            <div className="error-box" style={{marginTop: '10px'}}>
                                <p>{branchError}</p>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;