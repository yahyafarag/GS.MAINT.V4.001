import React, { useEffect, useState } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { supabase } from '@/src/shared/lib/supabase';
import { Package, AlertCircle, TrendingUp, DollarSign } from 'lucide-react';
import { ColumnConfig } from '@/src/shared/types';

const customColumns: ColumnConfig[] = [
  { key: 'name', label: 'اسم الصنف', type: 'text' },
  { key: 'part_number', label: 'رقم القطعة', type: 'text' },
  { key: 'quantity', label: 'الكمية', type: 'number' },
  { key: 'min_level', label: 'الحد الأدنى', type: 'number' },
  { key: 'unit_price', label: 'سعر الوحدة', type: 'currency' },
  { key: 'unit', label: 'الوحدة', type: 'text' },
  { key: 'category', label: 'التصنيف', type: 'text' }
];

export default function InventoryPage() {
  const [summary, setSummary] = useState({
    totalItems: 0,
    lowStock: 0,
    totalValue: 0
  });

  useEffect(() => {
    fetchInventorySummary();

    const channel = supabase
      .channel('inventory-summary-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory' },
        () => {
          fetchInventorySummary();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchInventorySummary = async () => {
    const { data, error } = await supabase.from('inventory').select('*');
    if (!error && data) {
      const low = data.filter(item => item.quantity <= (item.min_level || item.min_quantity || 5)).length;
      const value = data.reduce((acc, item) => acc + (item.quantity * (item.unit_price || 0)), 0);
      setSummary({
        totalItems: data.length,
        lowStock: low,
        totalValue: value
      });
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, subtext, isCurrency = false }: any) => (
    <div className={`bg-slate-900/50 backdrop-blur-sm p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all duration-300 group relative overflow-hidden ${title.includes('منخفض') && value > 0 ? 'border-red-500/30 bg-red-900/10' : ''}`}>
      <div className={`absolute top-0 right-0 w-32 h-32 ${color} opacity-[0.03] rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-110`}></div>
      
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-slate-400 text-sm font-medium mb-2 flex items-center gap-2">
            {title}
          </p>
          <h3 className={`text-3xl font-bold font-sans tracking-tight ${title.includes('منخفض') && value > 0 ? 'text-red-400' : 'text-white'}`}>
            {isCurrency ? value.toLocaleString() : value}
            {isCurrency && <span className="text-sm font-medium text-slate-500 mr-1">ج.م</span>}
          </h3>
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
            المخزون والمستودعات
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            إدارة المخزون
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            مراقبة مستويات المخزون، قطع الغيار، والتنبيهات المبكرة للنقص
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard 
          title="إجمالي الأصناف" 
          value={summary.totalItems} 
          icon={Package} 
          color="bg-blue-600"
          subtext="صنف مسجل في النظام"
        />

        <StatCard 
          title="أصناف منخفضة المخزون" 
          value={summary.lowStock} 
          icon={AlertCircle} 
          color={summary.lowStock > 0 ? "bg-red-600" : "bg-emerald-600"}
          subtext={summary.lowStock > 0 ? "تحتاج إلى إعادة طلب فوري" : "المخزون في حالة جيدة"}
        />

        <StatCard 
          title="إجمالي قيمة المخزون" 
          value={summary.totalValue} 
          icon={DollarSign} 
          color="bg-amber-500"
          subtext="القيمة التقديرية الحالية"
          isCurrency={true}
        />
      </div>

      <SovereignTable 
        tableName="inventory" 
        title="المخزون المركزي" 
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
