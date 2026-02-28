import React, { useEffect, useState } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { supabase } from '@/src/shared/lib/supabase';
import { Building2, MapPin, CheckCircle, AlertTriangle } from 'lucide-react';
import { ColumnConfig, FormConfig } from '@/src/shared/types';

const customColumns: ColumnConfig[] = [
  { key: 'name', label: 'اسم الفرع', type: 'text' },
  { key: 'brand', label: 'العلامة التجارية', type: 'text' },
  { key: 'sector', label: 'القطاع', type: 'text' },
  { key: 'city', label: 'المدينة', type: 'text' },
  { key: 'governorate', label: 'المحافظة', type: 'text' },
  { key: 'address', label: 'العنوان', type: 'text' },
  { key: 'phone', label: 'رقم الهاتف', type: 'text' },
  { key: 'latitude', label: 'Lat', type: 'text' },
  { key: 'longitude', label: 'Lng', type: 'text' },
  { key: 'created_at', label: 'تاريخ الإضافة', type: 'date' }
];

const customFormConfig: FormConfig = {
  title: 'بيانات الفرع',
  fields: [
    { key: 'name', label: 'اسم الفرع', type: 'text', required: true },
    { key: 'brand', label: 'العلامة التجارية', type: 'text' },
    { key: 'sector', label: 'القطاع', type: 'text' },
    { key: 'city', label: 'المدينة', type: 'text' },
    { key: 'governorate', label: 'المحافظة', type: 'text' },
    { key: 'address', label: 'العنوان', type: 'textarea' },
    { key: 'phone', label: 'رقم الهاتف', type: 'text' },
    { key: 'latitude', label: 'دائرة العرض (Lat)', type: 'number' },
    { key: 'longitude', label: 'خط الطول (Lng)', type: 'number' }
  ]
};

export default function BranchesPage() {
  const [stats, setStats] = useState({
    total: 0,
    retail: 0,
    production: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const { data, error } = await supabase.from('branches').select('sector');
    if (!error && data) {
      setStats({
        total: data.length,
        retail: data.filter(b => b.sector === 'Retail' || b.sector === 'retail' || b.sector === 'تجزئة').length,
        production: data.filter(b => b.sector === 'Production' || b.sector === 'production' || b.sector === 'إنتاج').length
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
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-blue-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
            إدارة الفروع والمواقع
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            الفروع
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            إدارة شبكة الفروع، المواقع الجغرافية، وحالة التشغيل
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard 
          title="إجمالي الفروع" 
          value={stats.total} 
          icon={Building2} 
          color="bg-blue-600"
          subtext="فرع مسجل"
        />
        <StatCard 
          title="فروع التجزئة" 
          value={stats.retail} 
          icon={CheckCircle} 
          color="bg-emerald-600"
          subtext="قطاع التجزئة"
        />
        <StatCard 
          title="فروع الإنتاج" 
          value={stats.production} 
          icon={AlertTriangle} 
          color="bg-amber-600"
          subtext="قطاع الإنتاج"
        />
      </div>

      <SovereignTable 
        tableName="branches" 
        title="قائمة الفروع" 
        customColumns={customColumns}
        customFormConfig={customFormConfig}
        enableRealtime={true}
      />
    </div>
  );
}
