import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/modules/auth/context/AuthContext';
import { 
  LayoutDashboard, Ticket, Users, LogOut, 
  Map, Building2, Tag, Layers, Database, Box, FileText, Star, X, BarChart3,
  ChevronRight, Settings, Shield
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

  const NavItem = ({ to, icon: Icon, label, end = false }: any) => (
    <NavLink
      to={to}
      end={end}
      onClick={onClose}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden mb-1 ${
          isActive 
            ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-900/40 translate-x-1' 
            : 'text-slate-400 hover:bg-slate-800/50 hover:text-white hover:translate-x-1'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <div className={`absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${isActive ? 'hidden' : ''}`} />
          <Icon className={`w-5 h-5 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'}`} />
          <span className="font-medium text-sm relative z-10">{label}</span>
          {isActive && (
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white/20 rounded-l-full" />
          )}
        </>
      )}
    </NavLink>
  );

  const SectionLabel = ({ label }: { label: string }) => (
    <div className="px-4 mt-8 mb-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
      <span className="w-8 h-[1px] bg-slate-800"></span>
      {label}
    </div>
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 z-40 lg:hidden backdrop-blur-sm transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed lg:static inset-y-0 right-0 z-50
        w-72 bg-slate-950 border-l border-slate-800/50 h-screen flex flex-col shadow-2xl
        transform transition-transform duration-300 ease-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo Area */}
        <div className="p-6 pb-6 flex items-center justify-between relative">
          <div className="flex items-center gap-3.5 group cursor-pointer" onClick={() => navigate('/')}>
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20 group-hover:shadow-blue-900/40 transition-all duration-300 group-hover:scale-105">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-950 flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
              </div>
            </div>
            <div>
              <h1 className="font-bold text-lg text-white tracking-tight leading-none font-sans">MD.HOLDING</h1>
              <p className="text-[10px] text-blue-400 font-medium mt-1 tracking-wide">الإدارة الهندسية الموحدة</p>
            </div>
          </div>
          {/* Close Button (Mobile Only) */}
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-2 overflow-y-auto custom-scrollbar space-y-0.5">
          <NavItem to="/" icon={LayoutDashboard} label="لوحة القيادة" end={true} />

          <SectionLabel label="العمليات الميدانية" />
          <NavItem to="/tickets" icon={Ticket} label="إدارة البلاغات" />
          {(profile?.role === 'admin' || profile?.role === 'technician') && (
            <NavItem to="/inventory" icon={Box} label="المخزون وقطع الغيار" />
          )}

          {(profile?.role === 'admin' || profile?.role === 'manager') && (
            <>
              <SectionLabel label="الموارد البشرية" />
              {profile?.role === 'admin' && <NavItem to="/users" icon={Users} label="فريق العمل" />}
              <NavItem to="/reports" icon={BarChart3} label="التقارير والتحليلات" />
              <NavItem to="/evaluations" icon={Star} label="تقييمات الجودة" />
            </>
          )}

          {(profile?.role === 'admin' || profile?.role === 'manager') && (
            <>
              <SectionLabel label="إدارة الأصول" />
              {profile?.role === 'admin' && <NavItem to="/branches" icon={Building2} label="الفروع" />}
              <NavItem to="/assets" icon={Layers} label="الأصول والمعدات" />
            </>
          )}

          {profile?.role === 'admin' && (
            <>
              <SectionLabel label="إعدادات النظام" />
              <NavItem to="/sectors" icon={Map} label="القطاعات" />
              <NavItem to="/areas" icon={Map} label="المناطق" />
              <NavItem to="/brands" icon={Tag} label="العلامات التجارية" />
              <NavItem to="/categories" icon={FileText} label="تصنيفات الأعطال" />
              <div className="my-4 border-t border-slate-800/50" />
              <NavItem to="/schema-editor" icon={Database} label="محرر النظام الذكي" />
            </>
          )}
        </nav>

        {/* User Profile & Logout */}
        <div className="p-4 border-t border-slate-800/50 bg-slate-900/50 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-4 p-2 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md shrink-0 text-sm">
              {profile?.full_name?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{profile?.full_name || 'مستخدم'}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Shield className="w-3 h-3 text-emerald-400" />
                <p className="text-[10px] text-slate-400 truncate capitalize font-medium">
                  {profile?.role || 'Technician'}
                </p>
              </div>
            </div>
            <button className="text-slate-400 hover:text-white p-1.5 hover:bg-slate-700 rounded-lg transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-700/50 text-slate-400 hover:bg-red-950/30 hover:text-red-400 hover:border-red-900/30 transition-all duration-300 text-sm font-bold group"
          >
            <LogOut className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>
    </>
  );
}
