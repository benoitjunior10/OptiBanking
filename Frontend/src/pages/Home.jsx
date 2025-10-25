import React from 'react';
import { Link } from 'react-router-dom';

function Home() {
    return (
        <div className="home-container">
            <div className="home-content">
                <h1 className="service">Votre service bancaire <span className="opti">optimisé.</span></h1>
                <p>
                    Notre solution offre un moyen transparent de gérer vos comptes et
                    d'effectuer des retraits sécurisés.
                </p>
                
                <h2 className="etape">Veuillez suivre ces étapes</h2>
                <ol>
                    <li>Inscrivez-vous et liez votre compte bancaire.</li>
                    <li>Faites votre demande de retrait depuis l'application.</li>
                    <li>Recevez votre code de retrait unique.</li>
                    <li>Allez à la banque, présentez le code, et recevez votre argent.</li>
                </ol>

                <Link to="/login" className="button button-primary button-large" style={{marginTop: '1rem',backgroundColor: '#000066'}}>
                    Commencer
                </Link>
            </div>
            <div className="home-visual">
                
            </div>
        </div>
    );
}

export default Home;