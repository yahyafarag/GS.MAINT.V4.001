import React, { useEffect, useState } from 'react';
import { supabase } from '@/src/shared/lib/supabase';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { FileText, Download, Filter, Calendar, TrendingUp, Clock, CheckCircle, Package, MapPin, BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>({
    ticketsByMonth: [],
    ticketsByBranch: [],
    performanceByTech: [],
    categoryDistribution: [],
    ticketsByBrand: [],
    ticketsBySector: [],
    ticketsByGov: []
  });

  useEffect(() => {
    fetchReportData();

    const channel = supabase
      .channel('reports-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tickets' },
        () => {
          fetchReportData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const { data: analytics, error } = await supabase.rpc('get_analytics_summary');

      if (error) throw error;

      if (analytics) {
        // Format months to Arabic if needed, using rawDate
        const formattedMonths = (analytics.ticketsByMonth || []).map((item: any) => ({
          ...item,
          month: item.rawDate ? format(new Date(item.rawDate), 'MMM yyyy', { locale: ar }) : item.month
        }));

        setData({
          ticketsByBranch: [],
          performanceByTech: [],
          categoryDistribution: [],
          ticketsByBrand: [],
          ticketsBySector: [],
          ticketsByGov: [],
          ...analytics,
          ticketsByMonth: formattedMonths
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6'];

  const ChartCard = ({ title, icon: Icon, children, className = "" }: any) => (
    <div className={`bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col hover:border-slate-700 transition-all duration-300 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-white font-bold flex items-center gap-2 text-lg">
          <div className="p-2 bg-slate-800 rounded-xl text-blue-400 border border-slate-700/50">
            <Icon className="w-5 h-5" />
          </div>
          {title}
        </h3>
      </div>
      <div className="flex-1 w-full min-h-[300px]">
        {children}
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
            مركز التحليلات
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            التقارير التحليلية
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            تحليل شامل لأداء الصيانة، كفاءة الفروع، وتوزيع البلاغات
          </p>
        </div>
        
        <div className="flex items-center gap-3 relative z-10">
          <button className="flex items-center gap-2 px-5 py-3 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition-all text-sm font-bold backdrop-blur-sm">
            <Calendar className="w-4 h-4" />
            آخر 6 أشهر
          </button>
          <button className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all text-sm font-bold shadow-lg shadow-blue-900/20 hover:shadow-blue-900/40 hover:-translate-y-0.5">
            <Download className="w-4 h-4" />
            تصدير التقرير
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trend Chart */}
        <ChartCard title="اتجاه البلاغات (فتح vs إغلاق)" icon={TrendingUp}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.ticketsByMonth || []}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} dy={10} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Legend verticalAlign="top" height={36} />
              <Area type="monotone" dataKey="count" name="بلاغات مفتوحة" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCount)" strokeWidth={3} />
              <Area type="monotone" dataKey="resolved" name="بلاغات منجزة" stroke="#10b981" fillOpacity={1} fill="url(#colorResolved)" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Branch Performance */}
        <ChartCard title="أكثر الفروع طلباً للصيانة" icon={BarChart3}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.ticketsByBranch || []} layout="vertical" barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} width={100} />
              <Tooltip 
                cursor={{fill: '#1e293b', opacity: 0.4}}
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Bar dataKey="value" fill="#3b82f6" radius={[0, 6, 6, 0]}>
                {(data.ticketsByBranch || []).map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={index < 3 ? '#3b82f6' : '#1e293b'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Brand Distribution */}
        <ChartCard title="توزيع البلاغات حسب العلامة التجارية" icon={Package}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data.ticketsByBrand || []}
                cx="50%"
                cy="50%"
                innerRadius={80}
                outerRadius={120}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {(data.ticketsByBrand || []).map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Sector Distribution */}
        <ChartCard title="توزيع البلاغات حسب القطاع" icon={MapPin}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.ticketsBySector || []} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} dy={10} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                cursor={{fill: '#1e293b', opacity: 0.4}}
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Bar dataKey="value" fill="#10b981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Governorate Distribution */}
        <ChartCard title="توزيع البلاغات حسب المحافظة" icon={MapPin}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.ticketsByGov || []} layout="vertical" barSize={20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} width={80} />
              <Tooltip 
                cursor={{fill: '#1e293b', opacity: 0.4}}
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Technician Performance */}
        <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col hover:border-slate-700 transition-all duration-300">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-white font-bold flex items-center gap-2 text-lg">
              <div className="p-2 bg-slate-800 rounded-xl text-emerald-400 border border-slate-700/50">
                <CheckCircle className="w-5 h-5" />
              </div>
              أداء الفنيين (متوسط وقت الإصلاح)
            </h3>
          </div>
          <div className="space-y-4 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar">
            {(data.performanceByTech || []).map((tech: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-4 bg-slate-800/30 rounded-2xl border border-slate-800 hover:bg-slate-800/50 transition-colors group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-sm font-bold text-blue-400 border border-slate-700 group-hover:border-blue-500/30 group-hover:text-blue-300 transition-all">
                    {tech.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{tech.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{tech.total} بلاغ مسند</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-emerald-400 font-mono">{tech.avgTime}h</p>
                  <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">متوسط الإنجاز</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Distribution */}
        <ChartCard title="توزيع الأعطال حسب التصنيف" icon={Clock}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data.categoryDistribution || []}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {(data.categoryDistribution || []).map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
