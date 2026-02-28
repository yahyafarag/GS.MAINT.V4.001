import React, { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/src/modules/auth/context/AuthContext';
import Sidebar from './Sidebar';
import { Loader2, Menu, Bell, Search, User } from 'lucide-react';

export default function ProtectedLayout() {
  const { user, profile, loading } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'لوحة القيادة';
    if (path.startsWith('/tickets')) return 'إدارة البلاغات';
    if (path === '/inventory') return 'المخزون';
    if (path === '/branches') return 'الفروع';
    if (path === '/assets') return 'الأصول';
    if (path === '/users') return 'فريق العمل';
    if (path === '/evaluations') return 'التقييمات';
    if (path === '/schema-editor') return 'محرر النظام';
    return 'النظام';
  };

  return (
    <div className="flex h-screen bg-slate-950 font-sans text-slate-100 overflow-hidden" dir="rtl">
      {/* Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative w-full transition-all duration-300">
        
        {/* Global Header */}
        <header className="bg-slate-900/50 backdrop-blur-md border-b border-slate-800 p-4 flex items-center justify-between sticky top-0 z-30 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-blue-600 via-amber-500 to-red-600"></div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 -mr-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            
            <div className="hidden lg:flex flex-col">
              <h2 className="text-white font-bold text-lg leading-none">{getPageTitle()}</h2>
              <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1">
                <span>الرئيسية</span>
                <span>/</span>
                <span className="text-blue-500">{getPageTitle()}</span>
              </div>
            </div>
            
            <span className="lg:hidden font-bold text-lg text-white font-mono">MD.HOLDING</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden sm:flex items-center gap-1">
              <button className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors">
                <Search className="w-5 h-5" />
              </button>
              <button className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors relative">
                <Bell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-slate-900"></span>
              </button>
            </div>
            
            <div className="h-8 w-px bg-slate-800 hidden sm:block"></div>
            
            <div className="flex items-center gap-3 pl-1">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-bold text-white leading-none">{profile?.full_name}</span>
                <span className="text-[9px] text-slate-500 uppercase mt-1 tracking-tighter">{profile?.role}</span>
              </div>
              <div className="w-9 h-9 bg-slate-800 rounded-xl flex items-center justify-center text-blue-400 font-bold text-sm shadow-lg border border-slate-700">
                <User className="w-5 h-5" />
              </div>
            </div>
          </div>
        </header>

        {/* Content Scroll Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 lg:p-8 w-full">
          <div className="max-w-7xl mx-auto w-full pb-20 lg:pb-0">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
