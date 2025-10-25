import React, { useState } from 'react';
import { useUser } from '../context/UserContext';
import { useNavigate } from 'react-router-dom';

function LoginPage() {
    const { login, signup } = useUser();
    const navigate = useNavigate();
    const [isLogin, setIsLogin] = useState(true);
    const [errors, setErrors] = useState([]);
    
    // Champs communs
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    
    // Champs pour l'inscription
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        setErrors([]);
        
        const endpoint = isLogin ? '/api/login' : '/api/signup';
        const body = isLogin 
            ? { username, password }
            : { username, password, full_name: fullName, phone_number: phone };

        fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
        .then(r => {
            if (r.ok) {
                r.json().then(userData => {
                    isLogin ? login(userData) : signup(userData);
                    if (userData.is_admin) {
                        navigate('/admin');
                    } else {
                        navigate('/dashboard');
                    }
                });
            } else {
                r.json().then(err => setErrors(err.errors || ["Une erreur s'est produite."]));
            }
        });
    };

    return (
        <div className="form-container auth-container">
            <h2>{isLogin ? 'Connexion' : 'Inscription'}</h2>
            
            {errors.length > 0 && (
                <div className="error-box">
                    {errors.map((err, idx) => <p key={idx}>{err}</p>)}
                </div>
            )}

            <form onSubmit={handleSubmit} style={{marginTop: '1.5rem'}}>
                {!isLogin && (
                    <>
                        <label>Nom Complet</label>
                        <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required />
                        <label>Téléphone</label>
                        <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} required />
                    </>
                )}
                <label>Nom d'utilisateur</label>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)} required />
                <label>Mot de passe</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                
                <button type="submit" className="button button-primary full-width" style={{marginTop: '1rem'}}>
                    {isLogin ? 'Se connecter' : "S'inscrire"}
                </button>
            </form>

            <button onClick={() => setIsLogin(!isLogin)} className="toggle-auth">
                {isLogin ? "Pas de compte ? S'inscrire" : "Déjà un compte ? Se connecter"}
            </button>
        </div>
    );
}

export default LoginPage;