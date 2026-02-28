import React, { useEffect, useState } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { supabase } from '@/src/shared/lib/supabase';
import { Layers, Wrench, AlertTriangle, CheckCircle, Activity } from 'lucide-react';
import { ColumnConfig } from '@/src/shared/types';

const customColumns: ColumnConfig[] = [
  { key: 'name', label: 'اسم الأصل', type: 'text' },
  { key: 'model', label: 'الموديل', type: 'text' },
  { key: 'serial_number', label: 'الرقم التسلسلي', type: 'text' },
  { key: 'status', label: 'الحالة', type: 'badge', variant: 'status' },
  { key: 'purchase_date', label: 'تاريخ الشراء', type: 'date' },
  { key: 'warranty_expiry', label: 'انتهاء الضمان', type: 'date' }
];

export default function AssetsPage() {
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    maintenance: 0,
    retired: 0
  });

  useEffect(() => {
    fetchSummary();

    const channel = supabase
      .channel('assets-summary-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'maintenance_assets' },
        () => {
          fetchSummary();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchSummary = async () => {
    const { data, error } = await supabase.from('maintenance_assets').select('status');
    if (!error && data) {
      setSummary({
        total: data.length,
        active: data.filter(a => a.status === 'active').length,
        maintenance: data.filter(a => a.status === 'maintenance').length,
        retired: data.filter(a => a.status === 'retired').length
      });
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
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-emerald-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            إدارة الأصول والمعدات
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            سجل الأصول
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            تتبع وإدارة كافة الأصول والمعدات وحالتها الفنية
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard 
          title="إجمالي الأصول" 
          value={summary.total} 
          icon={Layers} 
          color="bg-blue-600"
          subtext="جميع الأصول المسجلة"
        />
        <StatCard 
          title="أصول نشطة" 
          value={summary.active} 
          icon={CheckCircle} 
          color="bg-emerald-600"
          subtext="تعمل بكفاءة"
        />
        <StatCard 
          title="تحت الصيانة" 
          value={summary.maintenance} 
          icon={Wrench} 
          color="bg-amber-500"
          subtext="جاري إصلاحها"
        />
        <StatCard 
          title="أصول متوقفة" 
          value={summary.retired} 
          icon={AlertTriangle} 
          color="bg-red-600"
          subtext="خارج الخدمة"
        />
      </div>

      <SovereignTable 
        tableName="maintenance_assets" 
        title="قائمة الأصول" 
        customColumns={customColumns}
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
