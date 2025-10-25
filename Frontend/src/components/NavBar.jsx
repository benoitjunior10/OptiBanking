import React from 'react';
import { NavLink } from 'react-router-dom';
import { useUser } from '../context/UserContext';

function NavBar() {
    const { user, logout } = useUser();

    const logoLink = user ? (user.is_admin ? "/admin" : "/dashboard") : "/";

    return (
        <nav className="navbar">
            <NavLink to={logoLink} className="nav-logo">
                <img src="/logo.png" alt="OptiBanking Logo" />
            </NavLink>
            
            <div className="navbar-links">
                {user ? (
                    <>
                        <div className="navbar-links-left">
                            {user.is_admin ? (
                                <NavLink to="/admin" className="navbar-link admin-link">
                                    GESTION
                                </NavLink>
                            ) : (
                                <>
                                    <NavLink to="/dashboard" className="navbar-link">Tableau de bord</NavLink>
                                    <NavLink to="/new-request" className="navbar-link">Nouvelle Demande</NavLink>
                                    <NavLink to="/history" className="navbar-link">Historique</NavLink>
                                </>
                            )}
                        </div>
                        
                        <div className="navbar-links-right">
                            <span className="navbar-welcome">Bonjour, {user.full_name}</span>
                            <button onClick={logout} className="button-logout">
                                {/* dekonekte */}
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                    <path fillRule="evenodd" d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0v2z"/>
                                    <path fillRule="evenodd" d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3z"/>
                                </svg>
                                Déconnexion
                            </button>
                        </div>
                    </>
                ) : (
                    // Lien pou lew poko konekte
                    <div className="navbar-links-right">
                        <NavLink to="/" className="navbar-link">Accueil</NavLink>
                        <NavLink to="/login" className="navbar-link">Connexion</NavLink>
                    </div>
                )}
            </div>
        </nav>
    );
}

export default NavBar;