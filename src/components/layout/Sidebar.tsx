import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  LayoutDashboard, Ticket, Users, LogOut, 
  Map, Building2, Tag, Layers, Database, Box, FileText, Star, X
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { signOut, profile } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const NavItem = ({ to, icon: Icon, label }: any) => (
    <NavLink
      to={to}
      onClick={onClose}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group mb-1 ${
          isActive 
            ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
        }`
      }
    >
      <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
      <span className="font-medium text-sm">{label}</span>
    </NavLink>
  );

  const SectionLabel = ({ label }: { label: string }) => (
    <div className="px-4 mt-6 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
      {label}
    </div>
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed lg:static inset-y-0 right-0 z-50
        w-72 bg-slate-950 border-l border-slate-800 h-screen flex flex-col shadow-2xl
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo Area */}
        <div className="p-6 pb-4 border-b border-slate-800 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-amber-500 to-red-600"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center shadow-lg border border-slate-700 shrink-0 group overflow-hidden">
              <div className="flex gap-0.5 h-full w-full items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                <div className="w-1.5 h-4 bg-blue-600 rounded-full"></div>
                <div className="w-1.5 h-6 bg-amber-500 rounded-full"></div>
                <div className="w-1.5 h-4 bg-red-600 rounded-full"></div>
              </div>
            </div>
            <div>
              <h1 className="font-bold text-lg text-white tracking-tight leading-tight font-mono">MD.HOLDING</h1>
              <p className="text-[10px] text-slate-400 font-medium">الإدارة الهندسية الموحدة</p>
            </div>
          </div>
          {/* Close Button (Mobile Only) */}
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto custom-scrollbar">
          <NavItem to="/" icon={LayoutDashboard} label="لوحة القيادة" />

          <SectionLabel label="العمليات الميدانية" />
          <NavItem to="/tickets" icon={Ticket} label="إدارة البلاغات" />
          <NavItem to="/inventory" icon={Box} label="المخزون وقطع الغيار" />

          <SectionLabel label="الموارد البشرية" />
          <NavItem to="/users" icon={Users} label="فريق العمل" />
          <NavItem to="/evaluations" icon={Star} label="تقييمات الجودة" />

          <SectionLabel label="إدارة الأصول" />
          <NavItem to="/branches" icon={Building2} label="الفروع" />
          <NavItem to="/assets" icon={Layers} label="الأصول والمعدات" />

          <SectionLabel label="إعدادات النظام" />
          <NavItem to="/sectors" icon={Map} label="القطاعات" />
          <NavItem to="/areas" icon={Map} label="المناطق" />
          <NavItem to="/brands" icon={Tag} label="العلامات التجارية" />
          <NavItem to="/categories" icon={FileText} label="تصنيفات الأعطال" />
          
          {profile?.role === 'admin' && (
            <>
              <div className="my-4 border-t border-slate-800" />
              <NavItem to="/schema-editor" icon={Database} label="محرر النظام الذكي" />
            </>
          )}
        </nav>

        {/* User Profile & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-900">
          <div className="flex items-center gap-3 mb-4 px-1">
            <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 font-bold border border-slate-700 shadow-sm shrink-0">
              {profile?.full_name?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{profile?.full_name || 'مستخدم'}</p>
              <p className="text-[10px] text-slate-400 truncate capitalize font-medium bg-slate-800 px-1.5 py-0.5 rounded inline-block mt-0.5">
                {profile?.role || 'Technician'}
              </p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:bg-red-900/20 hover:text-red-400 hover:border-red-900/30 transition-all text-sm font-bold bg-slate-800 shadow-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>
    </>
  );
}
