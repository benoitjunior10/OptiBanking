import React from 'react';
import { Navigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';

function AdminProtectedRoute({ children }) {
    const { user, isLoading } = useUser();

    if (isLoading) {
        return <h1 className="loading-screen">Chargement...</h1>; // Ou un spinner
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }
    
    if (!user.is_admin) {
         return <Navigate to="/dashboard" replace />;
    }

    return children;
}

export default AdminProtectedRoute;