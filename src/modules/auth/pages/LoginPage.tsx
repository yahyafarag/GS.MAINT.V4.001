import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/modules/auth/context/AuthContext';
import { Loader2, User, Lock, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const [employeeCode, setEmployeeCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signIn(employeeCode);
      navigate('/');
    } catch (error: any) {
      alert(error.message || 'فشل تسجيل الدخول. تأكد من كود الموظف.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Editorial Background Text */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[30vw] font-black text-slate-900/40 select-none pointer-events-none font-mono tracking-tighter leading-none whitespace-nowrap">
        MD.HOLDING
      </div>

      {/* Background Accents */}
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-600 via-amber-500 to-red-600"></div>
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl"></div>
      <div className="absolute top-1/2 -right-24 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl"></div>
      <div className="absolute -bottom-24 left-1/2 w-80 h-80 bg-red-600/10 rounded-full blur-3xl"></div>

      <div className="bg-slate-900 w-full max-w-md p-8 rounded-3xl shadow-2xl border border-slate-800 relative z-10">
        
        {/* Brand Logos Header */}
        <div className="flex justify-center items-center gap-4 mb-8">
          {/* B.Laban */}
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20 transform hover:-translate-y-1 transition-transform duration-300" title="B.Laban">
            <span className="text-white font-black text-lg tracking-tighter">BL</span>
          </div>
          {/* Konafa & Basbousa */}
          <div className="w-12 h-12 bg-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-amber-900/20 transform hover:-translate-y-1 transition-transform duration-300" title="Konafa & Basbousa">
            <span className="text-white font-bold text-lg">KB</span>
          </div>
          {/* Wahmy Burger */}
          <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-900/20 transform hover:-translate-y-1 transition-transform duration-300" title="Wahmy Burger">
            <span className="text-white font-black text-lg">WB</span>
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white font-mono tracking-wider mb-1">MD.HOLDING</h1>
          <p className="text-slate-400 text-sm font-medium">نظام الإدارة الهندسية الموحد</p>
          <div className="flex items-center justify-center gap-2 mt-3 text-[10px] text-slate-500 font-mono uppercase tracking-widest">
            <span>B.Laban</span>
            <span className="text-slate-700">•</span>
            <span>K&B</span>
            <span className="text-slate-700">•</span>
            <span>Wahmy</span>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-300 mb-2">كود الموظف</label>
            <div className="relative">
              <User className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl py-3.5 pr-12 pl-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder:text-slate-600"
                placeholder="مثال: 1001"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 group"
          >
            {loading ? <Loader2 className="animate-spin" /> : <ArrowRight className="group-hover:-translate-x-1 transition-transform" />}
            دخول للنظام
          </button>
        </form>
      </div>
    </div>
  );
}
