import React, { createContext, useState, useEffect, useContext } from 'react';

const UserContext = createContext();

export function UserProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetch("/api/check_session")
            .then(r => {
                if (r.ok) {
                    r.json().then(setUser);
                }
            })
            .finally(() => setIsLoading(false));
    }, []);

    const login = (userData) => {
        setUser(userData);
    };

    const logout = () => {
        fetch("/api/logout", { method: "DELETE" })
            .then(() => {
                setUser(null);
            });
    };

    const signup = (userData) => {
        setUser(userData);
    }
    
    // Mettre à jour l'utilisateur (apre yon demand) refresh
    const refreshUser = () => {
        if(user) {
            fetch("/api/me")
                .then(r => r.ok ? r.json() : null)
                .then(data => data && setUser(data));
        }
    }

    if (isLoading) {
        return <h1 className="loading-screen">Chargement de l'application...</h1>;
    }

    return (
        <UserContext.Provider value={{ user, setUser, login, logout, signup, refreshUser, isLoading }}>
            {children}
        </UserContext.Provider>
    );
}

export const useUser = () => useContext(UserContext);