import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedLayout from './components/layout/ProtectedLayout';
import LoginPage from './pages/LoginPage';

// Pages
import Dashboard from './pages/Dashboard';
import SectorsPage from './pages/SectorsPage';
import AreasPage from './pages/AreasPage';
import BrandsPage from './pages/BrandsPage';
import BranchesPage from './pages/BranchesPage';
import AssetsPage from './pages/AssetsPage';
import CategoriesPage from './pages/CategoriesPage';
import TicketsPage from './pages/TicketsPage';
import TicketDetailsPage from './pages/TicketDetailsPage';
import InventoryPage from './pages/InventoryPage';
import UsersPage from './pages/UsersPage';
import EvaluationsPage from './pages/EvaluationsPage';
import SchemaEditorPage from './pages/SchemaEditorPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Dashboard />} />
            
            {/* Operations */}
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/:id" element={<TicketDetailsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            
            {/* Management */}
            <Route path="/branches" element={<BranchesPage />} />
            <Route path="/assets" element={<AssetsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/evaluations" element={<EvaluationsPage />} />
            
            {/* System Settings */}
            <Route path="/sectors" element={<SectorsPage />} />
            <Route path="/areas" element={<AreasPage />} />
            <Route path="/brands" element={<BrandsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/schema-editor" element={<SchemaEditorPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
