import React, { useEffect, useState } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { supabase } from '@/src/shared/lib/supabase';
import { Map, MapPin } from 'lucide-react';
import { ColumnConfig, FormConfig } from '@/src/shared/types';

const customColumns: ColumnConfig[] = [
  { key: 'name', label: 'اسم المنطقة', type: 'text' },
  { key: 'city', label: 'المدينة', type: 'text' },
  { key: 'sectors.name', label: 'القطاع التابع له', type: 'text' },
  { key: 'created_at', label: 'تاريخ الإضافة', type: 'date' }
];

const customFormConfig: FormConfig = {
  title: 'بيانات المنطقة',
  fields: [
    { key: 'name', label: 'اسم المنطقة', type: 'text', required: true },
    { key: 'city', label: 'المدينة', type: 'text', required: true },
    { key: 'sector_id', label: 'القطاع التابع له', type: 'select', dataSource: 'sectors', dataLabel: 'name', required: true }
  ]
};

export default function AreasPage() {
  const [stats, setStats] = useState({
    total: 0,
    cities: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const { data, error } = await supabase.from('areas').select('city');
    if (!error && data) {
      const uniqueCities = new Set(data.map(a => a.city).filter(Boolean));
      setStats({
        total: data.length,
        cities: uniqueCities.size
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
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-teal-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-teal-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-teal-400 rounded-full animate-pulse"></span>
            التوزيع الجغرافي
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            المناطق
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            إدارة المناطق الجغرافية والمدن التابعة لكل قطاع
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <StatCard 
          title="إجمالي المناطق" 
          value={stats.total} 
          icon={Map} 
          color="bg-teal-600"
          subtext="منطقة جغرافية"
        />
        <StatCard 
          title="المدن المغطاة" 
          value={stats.cities} 
          icon={MapPin} 
          color="bg-cyan-600"
          subtext="مدينة رئيسية"
        />
      </div>

      <SovereignTable 
        tableName="areas" 
        title="قائمة المناطق" 
        selectQuery="*, sectors(name)"
        sortColumn="name"
        ascending={true}
        customColumns={customColumns}
        customFormConfig={customFormConfig}
        enableRealtime={true}
      />
    </div>
  );
}
