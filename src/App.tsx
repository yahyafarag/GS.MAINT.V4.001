import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Toaster } from 'sonner';
import ProtectedLayout from './components/layout/ProtectedLayout';
import RoleProtectedRoute from './components/layout/RoleProtectedRoute';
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
import ReportsPage from './pages/ReportsPage';
import SchemaEditorPage from './pages/SchemaEditorPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-center" richColors />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Dashboard />} />
            
            {/* Operations */}
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/:id" element={<TicketDetailsPage />} />
            <Route path="/inventory" element={
              <RoleProtectedRoute allowedRoles={['admin', 'technician']}>
                <InventoryPage />
              </RoleProtectedRoute>
            } />
            
            {/* Management */}
            <Route path="/branches" element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <BranchesPage />
              </RoleProtectedRoute>
            } />
            <Route path="/assets" element={
              <RoleProtectedRoute allowedRoles={['admin', 'manager']}>
                <AssetsPage />
              </RoleProtectedRoute>
            } />
            <Route path="/users" element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <UsersPage />
              </RoleProtectedRoute>
            } />
            <Route path="/reports" element={
              <RoleProtectedRoute allowedRoles={['admin', 'manager']}>
                <ReportsPage />
              </RoleProtectedRoute>
            } />
            <Route path="/evaluations" element={
              <RoleProtectedRoute allowedRoles={['admin', 'manager']}>
                <EvaluationsPage />
              </RoleProtectedRoute>
            } />
            
            {/* System Settings */}
            <Route path="/sectors" element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <SectorsPage />
              </RoleProtectedRoute>
            } />
            <Route path="/areas" element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <AreasPage />
              </RoleProtectedRoute>
            } />
            <Route path="/brands" element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <BrandsPage />
              </RoleProtectedRoute>
            } />
            <Route path="/categories" element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <CategoriesPage />
              </RoleProtectedRoute>
            } />
            <Route path="/schema-editor" element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <SchemaEditorPage />
              </RoleProtectedRoute>
            } />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
