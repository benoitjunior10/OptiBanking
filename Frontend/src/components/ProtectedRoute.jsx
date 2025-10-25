import React from 'react';
import { Navigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';

function ProtectedRoute({ children }) {
    const { user, isLoading } = useUser();

    if (isLoading) {
        return <h1 className="loading-screen">Chargement...</h1>; 
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.is_admin) {
        return <Navigate to="/admin" replace />;
    }

    return children;
}

export default ProtectedRoute;