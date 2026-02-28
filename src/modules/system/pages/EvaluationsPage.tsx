import React, { useEffect, useState } from 'react';
import SovereignTable from '@/src/shared/components/engine/SovereignTable';
import { supabase } from '@/src/shared/lib/supabase';
import { Star, TrendingUp, Award, Users } from 'lucide-react';

export default function EvaluationsPage() {
  const [stats, setStats] = useState({
    avgRating: 0,
    totalEvaluations: 0,
    topTechnician: '-'
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const { data, error } = await supabase.from('ticket_evaluations_view').select('*');
    if (!error && data && data.length > 0) {
      const avg = data.reduce((acc, curr) => acc + (curr.rating || 0), 0) / data.length;
      
      // Find top technician
      const techRatings: Record<string, { total: number, count: number }> = {};
      data.forEach(evalItem => {
        const name = evalItem.technician_name;
        if (!techRatings[name]) techRatings[name] = { total: 0, count: 0 };
        techRatings[name].total += evalItem.rating || 0;
        techRatings[name].count += 1;
      });

      let bestTech = '-';
      let bestAvg = 0;
      Object.entries(techRatings).forEach(([name, data]) => {
        const techAvg = data.total / data.count;
        if (techAvg > bestAvg) {
          bestAvg = techAvg;
          bestTech = name;
        }
      });

      setStats({
        avgRating: avg,
        totalEvaluations: data.length,
        topTechnician: bestTech
      });
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, subtext, stars }: any) => (
    <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all duration-300 group relative overflow-hidden">
      <div className={`absolute top-0 right-0 w-32 h-32 ${color} opacity-[0.03] rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-110`}></div>
      
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-slate-400 text-sm font-medium mb-2 flex items-center gap-2">
            {title}
          </p>
          <div className="flex items-center gap-2">
            <h3 className={`text-3xl font-bold text-white font-sans tracking-tight ${stars ? 'flex items-center gap-2' : ''}`}>
              {value}
            </h3>
            {stars && (
               <div className="flex gap-0.5">
                 {[...Array(5)].map((_, i) => (
                   <Star key={i} className={`w-4 h-4 ${i < Math.round(parseFloat(value)) ? 'fill-amber-400 text-amber-400' : 'text-slate-700'}`} />
                 ))}
               </div>
            )}
          </div>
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
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-amber-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
            الجودة والأداء
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            تقييمات الأداء
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            متابعة تقييمات العملاء ومؤشرات جودة الخدمة
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard 
          title="متوسط التقييم العام" 
          value={stats.avgRating.toFixed(1)} 
          icon={TrendingUp} 
          color="bg-amber-600"
          stars={true}
          subtext="بناءً على تقييمات العملاء"
        />
        <StatCard 
          title="إجمالي التقييمات" 
          value={stats.totalEvaluations} 
          icon={Award} 
          color="bg-blue-600"
          subtext="عملية تقييم مكتملة"
        />
        <StatCard 
          title="أفضل فني أداءً" 
          value={stats.topTechnician} 
          icon={Users} 
          color="bg-purple-600"
          subtext="أعلى متوسط تقييم"
        />
      </div>

      <SovereignTable 
        tableName="ticket_evaluations_view" 
        title="تقييمات الجودة" 
        sortColumn="closed_at"
        readOnly={true}
        customColumns={[
          { key: 'ticket_number', label: 'رقم البلاغ', type: 'text' },
          { key: 'title', label: 'العنوان', type: 'text' },
          { key: 'technician_name', label: 'الفني', type: 'text' },
          { key: 'branch_name', label: 'الفرع', type: 'text' },
          { key: 'rating', label: 'التقييم', type: 'stars' },
          { key: 'rating_comment', label: 'ملاحظات', type: 'text' },
          { key: 'closed_at', label: 'تاريخ الإغلاق', type: 'date' }
        ]}
        enableRealtime={true}
      />
    </div>
  );
}
