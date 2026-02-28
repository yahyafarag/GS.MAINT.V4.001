import React, { useEffect, useState } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { supabase } from '@/src/shared/lib/supabase';
import { PieChart, CheckCircle, XCircle } from 'lucide-react';
import { ColumnConfig, FormConfig } from '@/src/shared/types';

const customColumns: ColumnConfig[] = [
  { key: 'name', label: 'اسم القطاع', type: 'text' },
  { key: 'manager_name', label: 'مدير القطاع', type: 'text' },
  { key: 'is_active', label: 'الحالة', type: 'boolean' },
  { key: 'created_at', label: 'تاريخ الإضافة', type: 'date' }
];

const customFormConfig: FormConfig = {
  title: 'بيانات القطاع',
  fields: [
    { key: 'name', label: 'اسم القطاع', type: 'text', required: true },
    { key: 'manager_name', label: 'مدير القطاع', type: 'text' },
    { key: 'is_active', label: 'نشط', type: 'boolean' }
  ]
};

export default function SectorsPage() {
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const { data, error } = await supabase.from('sectors').select('is_active');
    if (!error && data) {
      setStats({
        total: data.length,
        active: data.filter(s => s.is_active).length,
        inactive: data.filter(s => !s.is_active).length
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
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-indigo-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></span>
            الهيكل التنظيمي
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            القطاعات
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            إدارة القطاعات الرئيسية وتعيين المدراء المسؤولين
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard 
          title="إجمالي القطاعات" 
          value={stats.total} 
          icon={PieChart} 
          color="bg-indigo-600"
          subtext="قطاع رئيسي"
        />
        <StatCard 
          title="قطاعات نشطة" 
          value={stats.active} 
          icon={CheckCircle} 
          color="bg-emerald-600"
          subtext="تعمل حالياً"
        />
        <StatCard 
          title="قطاعات متوقفة" 
          value={stats.inactive} 
          icon={XCircle} 
          color="bg-slate-600"
          subtext="غير نشطة"
        />
      </div>

      <SovereignTable 
        tableName="sectors" 
        title="قائمة القطاعات" 
        sortColumn="name"
        ascending={true}
        customColumns={customColumns}
        customFormConfig={customFormConfig}
        enableRealtime={true}
      />
    </div>
  );
}
