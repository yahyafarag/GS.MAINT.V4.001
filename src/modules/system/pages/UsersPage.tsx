import React, { useEffect, useState } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { supabase } from '@/src/shared/lib/supabase';
import { Users, ShieldCheck, UserCog, Wrench } from 'lucide-react';
import { ColumnConfig, FormConfig } from '@/src/shared/types';

const customColumns: ColumnConfig[] = [
  { key: 'full_name', label: 'الاسم الكامل', type: 'text' },
  { key: 'employee_code', label: 'كود الموظف', type: 'text' },
  { key: 'role', label: 'الدور الوظيفي', type: 'badge', variant: 'status' },
  { key: 'branches.name', label: 'الفرع', type: 'text' },
  { key: 'created_at', label: 'تاريخ الانضمام', type: 'date' }
];

const customFormConfig: FormConfig = {
  title: 'بيانات الموظف',
  fields: [
    { key: 'full_name', label: 'الاسم الكامل', type: 'text', required: true },
    { key: 'role', label: 'الدور الوظيفي', type: 'select', options: ['admin', 'manager', 'technician'], required: true },
    { key: 'branch_id', label: 'الفرع', type: 'select', dataSource: 'branches', dataLabel: 'name' }
  ]
};

export default function UsersPage() {
  const [stats, setStats] = useState({
    total: 0,
    admins: 0,
    managers: 0,
    technicians: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const { data, error } = await supabase.from('profiles').select('role');
    if (!error && data) {
      setStats({
        total: data.length,
        admins: data.filter(u => u.role === 'admin').length,
        managers: data.filter(u => u.role === 'manager').length,
        technicians: data.filter(u => u.role === 'technician').length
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
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-purple-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-purple-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></span>
            إدارة الموارد البشرية
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            فريق العمل
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            إدارة صلاحيات المستخدمين، الأدوار الوظيفية، وتوزيع الفرق الميدانية
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard 
          title="إجمالي الموظفين" 
          value={stats.total} 
          icon={Users} 
          color="bg-blue-600"
          subtext="مستخدم نشط"
        />
        <StatCard 
          title="مدراء النظام" 
          value={stats.admins} 
          icon={ShieldCheck} 
          color="bg-purple-600"
          subtext="صلاحيات كاملة"
        />
        <StatCard 
          title="مدراء المناطق" 
          value={stats.managers} 
          icon={UserCog} 
          color="bg-indigo-500"
          subtext="إشراف ومتابعة"
        />
        <StatCard 
          title="الفنيين" 
          value={stats.technicians} 
          icon={Wrench} 
          color="bg-emerald-600"
          subtext="العمليات الميدانية"
        />
      </div>

      <SovereignTable 
        tableName="profiles" 
        title="قائمة الموظفين" 
        selectQuery="*, branches(name)"
        customColumns={customColumns}
        customFormConfig={customFormConfig}
        enableRealtime={true}
      />
    </div>
  );
}
