import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { 
  LayoutDashboard, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Wrench, 
  TrendingUp,
  Activity
} from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    closedTickets: 0,
    totalAssets: 0,
    totalBranches: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      
      // Parallel requests for better performance
      const [
        { count: totalTickets },
        { count: openTickets },
        { count: inProgressTickets },
        { count: closedTickets },
        { count: totalAssets },
        { count: totalBranches }
      ] = await Promise.all([
        supabase.from('tickets').select('*', { count: 'exact', head: true }),
        supabase.from('tickets').select('*', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('tickets').select('*', { count: 'exact', head: true }).eq('status', 'in_progress'),
        supabase.from('tickets').select('*', { count: 'exact', head: true }).eq('status', 'closed'),
        supabase.from('maintenance_assets').select('*', { count: 'exact', head: true }),
        supabase.from('branches').select('*', { count: 'exact', head: true })
      ]);

      setStats({
        totalTickets: totalTickets || 0,
        openTickets: openTickets || 0,
        inProgressTickets: inProgressTickets || 0,
        closedTickets: closedTickets || 0,
        totalAssets: totalAssets || 0,
        totalBranches: totalBranches || 0
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, subtext }: any) => (
    <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden group hover:border-slate-700 transition-all">
      <div className={`absolute top-0 right-0 w-24 h-24 ${color} opacity-5 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110`}></div>
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-slate-400 text-sm font-medium mb-1">{title}</p>
          <h3 className="text-3xl font-bold text-white font-mono tracking-tight">{loading ? '-' : value}</h3>
          {subtext && <p className="text-xs text-slate-500 mt-2">{subtext}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-white`}>
          <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <LayoutDashboard className="w-8 h-8 text-blue-500" />
          لوحة المعلومات
        </h1>
        <p className="text-slate-400 mt-1">نظرة عامة على أداء الصيانة في MD.HOLDING</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="إجمالي البلاغات" 
          value={stats.totalTickets} 
          icon={Activity} 
          color="bg-blue-600"
          subtext="جميع البلاغات المسجلة"
        />
        <StatCard 
          title="بلاغات مفتوحة" 
          value={stats.openTickets} 
          icon={AlertCircle} 
          color="bg-red-600"
          subtext="تحتاج إلى اتخاذ إجراء"
        />
        <StatCard 
          title="قيد التنفيذ" 
          value={stats.inProgressTickets} 
          icon={Clock} 
          color="bg-amber-500"
          subtext="جاري العمل عليها حالياً"
        />
        <StatCard 
          title="تم الإغلاق" 
          value={stats.closedTickets} 
          icon={CheckCircle2} 
          color="bg-emerald-600"
          subtext="تم حلها بنجاح"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-slate-800 rounded-xl text-blue-400">
              <Building2 className="w-8 h-8" />
            </div>
            <div>
              <p className="text-slate-400 text-sm">إجمالي الفروع</p>
              <h3 className="text-2xl font-bold text-white">{loading ? '-' : stats.totalBranches}</h3>
            </div>
          </div>
          <div className="h-12 w-px bg-slate-800"></div>
          <div className="flex items-center gap-4">
            <div className="p-4 bg-slate-800 rounded-xl text-amber-400">
              <Wrench className="w-8 h-8" />
            </div>
            <div>
              <p className="text-slate-400 text-sm">إجمالي الأصول</p>
              <h3 className="text-2xl font-bold text-white">{loading ? '-' : stats.totalAssets}</h3>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-900/50 to-slate-900 p-6 rounded-2xl border border-blue-900/30 shadow-xl flex flex-col justify-center relative overflow-hidden">
          <div className="absolute right-0 bottom-0 opacity-10">
            <TrendingUp className="w-32 h-32 text-blue-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2 relative z-10">مؤشر الأداء</h3>
          <p className="text-slate-300 text-sm relative z-10 mb-4">
            نسبة إغلاق البلاغات الحالية هي 
            <span className="font-bold text-white mx-1">
              {stats.totalTickets > 0 ? Math.round((stats.closedTickets / stats.totalTickets) * 100) : 0}%
            </span>
          </p>
          <div className="w-full bg-slate-800 rounded-full h-2 relative z-10">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all duration-1000" 
              style={{ width: `${stats.totalTickets > 0 ? (stats.closedTickets / stats.totalTickets) * 100 : 0}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
