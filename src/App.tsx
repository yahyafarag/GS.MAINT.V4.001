import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/src/modules/auth/context/AuthContext';
import { Toaster } from 'sonner';
import ProtectedLayout from '@/src/shared/components/layout/ProtectedLayout';
import RoleProtectedRoute from '@/src/shared/components/layout/RoleProtectedRoute';
import LoginPage from '@/src/modules/auth/pages/LoginPage';

// Pages
import Dashboard from '@/src/modules/dashboard/pages/Dashboard';
import SectorsPage from '@/src/modules/organization/pages/SectorsPage';
import AreasPage from '@/src/modules/organization/pages/AreasPage';
import BrandsPage from '@/src/modules/organization/pages/BrandsPage';
import BranchesPage from '@/src/modules/organization/pages/BranchesPage';
import AssetsPage from '@/src/modules/assets/pages/AssetsPage';
import CategoriesPage from '@/src/modules/system/pages/CategoriesPage';
import TicketsPage from '@/src/modules/tickets/pages/TicketsPage';
import TicketDetailsPage from '@/src/modules/tickets/pages/TicketDetailsPage';
import InventoryPage from '@/src/modules/inventory/pages/InventoryPage';
import UsersPage from '@/src/modules/system/pages/UsersPage';
import EvaluationsPage from '@/src/modules/system/pages/EvaluationsPage';
import ReportsPage from '@/src/modules/dashboard/pages/ReportsPage';
import SchemaEditorPage from '@/src/modules/system/pages/SchemaEditorPage';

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
