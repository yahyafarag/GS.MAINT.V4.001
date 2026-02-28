import React, { useState, useEffect } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { useNavigate } from 'react-router-dom';
import { ColumnConfig } from '@/src/shared/types';
import { supabase } from '@/src/shared/lib/supabase';
import { toast } from 'sonner';
import { FileText, AlertCircle, Clock, AlertOctagon } from 'lucide-react';

const customColumns: ColumnConfig[] = [
  { key: 'ticket_number', label: 'رقم البلاغ', type: 'text' },
  { key: 'title', label: 'العنوان', type: 'text' },
  { key: 'branches.name', label: 'الفرع', type: 'text' },
  { key: 'profiles.full_name', label: 'الفني', type: 'text' },
  { key: 'priority', label: 'الأولوية', type: 'badge', variant: 'priority' },
  { key: 'status', label: 'الحالة', type: 'badge', variant: 'status' },
  { key: 'created_at', label: 'تاريخ البلاغ', type: 'date' }
];

export default function TicketsPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    critical: 0
  });

  useEffect(() => {
    fetchStats();

    const channel = supabase
      .channel('tickets-realtime-page')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tickets' },
        (payload) => {
          fetchStats();
          if (payload.eventType === 'INSERT') {
            toast.info(`بلاغ جديد: ${payload.new.title}`);
          } else if (payload.eventType === 'UPDATE') {
            toast.info(`تحديث حالة البلاغ #${payload.new.ticket_number}`);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase.from('tickets').select('status, priority, priority_level');
      if (!error && data) {
        setStats({
          total: data.length,
          open: data.filter(t => t.status === 'open').length,
          inProgress: data.filter(t => t.status === 'in_progress').length,
          critical: data.filter(t => (t.priority || t.priority_level) === 'critical').length
        });
      }
    } catch (err) {
      console.error('Error fetching ticket stats:', err);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, subtext }: any) => (
    <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all duration-300 group relative overflow-hidden">
      <div className={`absolute top-0 right-0 w-32 h-32 ${color} opacity-[0.03] rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-110`}></div>
      
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-slate-400 text-sm font-medium mb-2 flex items-center gap-2">
            {title}
          </p>
          <h3 className="text-3xl font-bold text-white font-sans tracking-tight">{value}</h3>
          {subtext && <p className="text-xs text-slate-500 mt-2 font-medium">{subtext}</p>}
        </div>
        <div className={`p-3.5 rounded-2xl ${color} bg-opacity-10 text-white shadow-inner border border-white/5`}>
          <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-gradient-to-r from-slate-900 to-slate-900/50 p-8 rounded-3xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-blue-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
            مركز العمليات
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            إدارة البلاغات
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            متابعة البلاغات الواردة وتعيين المهام للفنيين
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard 
          title="إجمالي البلاغات" 
          value={stats.total} 
          icon={FileText} 
          color="bg-blue-600"
          subtext="بلاغ مسجل"
        />
        <StatCard 
          title="بلاغات مفتوحة" 
          value={stats.open} 
          icon={AlertCircle} 
          color="bg-red-600"
          subtext="بانتظار الإسناد"
        />
        <StatCard 
          title="قيد التنفيذ" 
          value={stats.inProgress} 
          icon={Clock} 
          color="bg-amber-500"
          subtext="جاري العمل عليها"
        />
        <StatCard 
          title="بلاغات حرجة" 
          value={stats.critical} 
          icon={AlertOctagon} 
          color="bg-rose-600"
          subtext="أولوية قصوى"
        />
      </div>

      <SovereignTable 
        tableName="tickets" 
        title="قائمة البلاغات"
        selectQuery="*, branches(name), profiles!assigned_to(full_name)"
        customColumns={customColumns}
        onView={(record) => navigate(`/tickets/${record.id}`)}
        allowedActions={{
          create: ['admin', 'manager'],
          update: ['admin', 'manager'],
          delete: ['admin']
        }}
        enableRealtime={true}
      />
    </div>
  );
}
