import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useUser } from './context/UserContext'

import Home from './pages/Home'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import NewRequestPage from './pages/NewRequestPage'
import RequestHistory from './pages/RequestHistory'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'

import AdminDashboard from './pages/AdminDashboard'
import AdminProtectedRoute from './components/AdminProtectedRoute'

function App() {
  const { user } = useUser()

  return (
    <BrowserRouter>
      <NavBar />
      <div className="container">
        <Routes>
          {/* Route publique */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Routes ki nesesite authentification */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/new-request" 
            element={
              <ProtectedRoute>
                <NewRequestPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/history" 
            element={
              <ProtectedRoute>
                <RequestHistory />
              </ProtectedRoute>
            } 
          />

          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <AdminDashboard />
              </AdminProtectedRoute>
            }
          />
          
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App