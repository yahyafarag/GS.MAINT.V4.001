import React, { useEffect, useState } from 'react';
import { supabase } from '@/src/shared/lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/modules/auth/context/AuthContext';
import { 
  LayoutDashboard, 
  AlertCircle, 
  CheckCircle2, 
  CheckCircle,
  Clock, 
  Building2, 
  Wrench, 
  TrendingUp,
  Activity,
  BarChart3,
  PieChart as PieChartIcon,
  PlusCircle,
  Users,
  Package,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal,
  MapPin
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  AreaChart,
  Area
} from 'recharts';
import TicketMap from '@/src/modules/tickets/components/TicketMap';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    closedTickets: 0,
    totalAssets: 0,
    totalBranches: 0,
    myTasks: 0
  });
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any>({
    ticketsByStatus: [],
    ticketsByPriority: [],
    assetsByStatus: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();

    const channel = supabase
      .channel('dashboard-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tickets' },
        () => {
          fetchStats();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const isTech = profile?.role === 'technician';

      // 1. Fetch Latest Tickets (always needed)
      const { data: latestTickets } = isTech 
        ? await supabase.from('tickets').select('*, branches(name)').eq('assigned_to', user?.id).order('created_at', { ascending: false }).limit(5)
        : await supabase.from('tickets').select('*, branches(name)').order('created_at', { ascending: false }).limit(5);
      
      setRecentTickets(latestTickets || []);

      // 2. Try Server-Side Aggregation (RPC)
      const { data: rpcData, error: rpcError } = await supabase.rpc('get_dashboard_stats', { 
        p_user_id: user?.id, 
        p_role: profile?.role 
      });

      if (!rpcError && rpcData) {
        // Use Server-Side Data
        setStats({
          totalTickets: rpcData.totalTickets,
          openTickets: rpcData.openTickets,
          inProgressTickets: rpcData.inProgressTickets,
          closedTickets: rpcData.closedTickets,
          totalAssets: rpcData.totalAssets,
          totalBranches: rpcData.totalBranches,
          myTasks: rpcData.myTasks
        });
        setChartData({
          ticketsByStatus: rpcData.ticketsByStatus,
          ticketsByPriority: rpcData.ticketsByPriority,
          assetsByStatus: rpcData.assetsByStatus
        });
        return; // Success! Skip fallback.
      }

      // 3. Fallback: Client-Side Aggregation (if RPC fails or doesn't exist)
      console.warn('RPC get_dashboard_stats failed or not found, falling back to client-side aggregation.', rpcError);
      
      const [
        { count: totalTickets },
        { count: totalBranches },
        { data: ticketsData },
        { data: assetsData }
      ] = await Promise.all([
        supabase.from('tickets').select('*', { count: 'exact', head: true }),
        supabase.from('branches').select('*', { count: 'exact', head: true }),
        supabase.from('tickets').select('status, priority, priority_level, assigned_to'),
        supabase.from('maintenance_assets').select('status')
      ]);

      setStats({
        totalTickets: totalTickets || 0,
        openTickets: ticketsData?.filter(t => t.status === 'open').length || 0,
        inProgressTickets: ticketsData?.filter(t => t.status === 'in_progress').length || 0,
        closedTickets: ticketsData?.filter(t => t.status === 'closed' || t.status === 'resolved').length || 0,
        totalAssets: assetsData?.length || 0,
        totalBranches: totalBranches || 0,
        myTasks: isTech ? ticketsData?.filter(t => t.assigned_to === user?.id && t.status !== 'closed' && t.status !== 'resolved').length : 0
      });

      // Process Chart Data
      if (ticketsData) {
        const statusCounts: Record<string, number> = {};
        const priorityCounts: Record<string, number> = {};
        
        ticketsData.forEach(t => {
          const status = t.status;
          const priority = t.priority || t.priority_level;
          statusCounts[status] = (statusCounts[status] || 0) + 1;
          if (priority) {
            priorityCounts[priority] = (priorityCounts[priority] || 0) + 1;
          }
        });

        setChartData((prev: any) => ({
          ...prev,
          ticketsByStatus: [
            { name: 'مفتوح', value: statusCounts.open || 0, color: '#ef4444' },
            { name: 'قيد التنفيذ', value: statusCounts.in_progress || 0, color: '#f59e0b' },
            { name: 'تم الحل', value: statusCounts.resolved || 0, color: '#10b981' },
            { name: 'مغلق', value: statusCounts.closed || 0, color: '#64748b' }
          ].filter(item => item.value > 0),
          ticketsByPriority: [
            { name: 'منخفض', value: priorityCounts.low || 0 },
            { name: 'متوسط', value: priorityCounts.medium || 0 },
            { name: 'عالي', value: priorityCounts.high || 0 },
            { name: 'حرج', value: priorityCounts.critical || 0 }
          ].filter(item => item.value > 0)
        }));
      }

      if (assetsData) {
        const assetStatusCounts: Record<string, number> = {};
        assetsData.forEach(a => {
          assetStatusCounts[a.status] = (assetStatusCounts[a.status] || 0) + 1;
        });
        setChartData((prev: any) => ({
          ...prev,
          assetsByStatus: [
            { name: 'نشط', value: assetStatusCounts.active || 0, color: '#10b981' },
            { name: 'صيانة', value: assetStatusCounts.maintenance || 0, color: '#f59e0b' },
            { name: 'متقاعد', value: assetStatusCounts.retired || 0, color: '#64748b' }
          ].filter(item => item.value > 0)
        }));
      }

    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, subtext, trend }: any) => (
    <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all duration-300 group relative overflow-hidden">
      <div className={`absolute top-0 right-0 w-32 h-32 ${color} opacity-[0.03] rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-110`}></div>
      
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-slate-400 text-sm font-medium mb-2 flex items-center gap-2">
            {title}
            {trend && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${trend === 'up' ? 'bg-emerald-900/30 text-emerald-400' : 'bg-red-900/30 text-red-400'}`}>
                {trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {trend === 'up' ? '+12%' : '-5%'}
              </span>
            )}
          </p>
          <h3 className="text-4xl font-bold text-white font-sans tracking-tight">{loading ? '-' : value}</h3>
          {subtext && <p className="text-xs text-slate-500 mt-2 font-medium">{subtext}</p>}
        </div>
        <div className={`p-3.5 rounded-2xl ${color} bg-opacity-10 text-white shadow-inner border border-white/5`}>
          <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
        </div>
      </div>
    </div>
  );

  const QuickAction = ({ title, icon: Icon, onClick, color, desc }: any) => (
    <button 
      onClick={onClick}
      className="flex flex-col items-start p-5 bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-800 hover:border-blue-500/30 hover:bg-slate-800/80 transition-all duration-300 group w-full text-right relative overflow-hidden"
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
      <div className={`p-3 rounded-xl ${color} bg-opacity-10 mb-3 group-hover:scale-110 transition-transform duration-300 border border-white/5`}>
        <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
      </div>
      <span className="text-base font-bold text-slate-200 group-hover:text-white transition-colors">{title}</span>
      {desc && <span className="text-xs text-slate-500 mt-1 group-hover:text-slate-400 transition-colors">{desc}</span>}
    </button>
  );

  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'صباح الخير';
    if (hour < 18) return 'مساء الخير';
    return 'طاب مساؤك';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-gradient-to-r from-slate-900 to-slate-900/50 p-8 rounded-3xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-blue-400 mb-2 font-medium text-sm">
            <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
            لوحة التحكم الرئيسية
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-2">
            {getWelcomeMessage()}، {profile?.full_name?.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-400 max-w-lg text-lg">
            إليك نظرة عامة على أداء النظام، حالة البلاغات، والعمليات الميدانية في MD.HOLDING
          </p>
        </div>
        
        <div className="flex items-center gap-3 relative z-10">
          <div className="flex flex-col items-end mr-4">
            <span className="text-xs text-slate-400 font-medium">حالة النظام</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              متصل ومستقر
            </span>
          </div>
          <button 
            onClick={fetchStats}
            className="p-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors border border-slate-700/50"
            title="تحديث البيانات"
          >
            <Activity className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard 
          title="إجمالي البلاغات" 
          value={stats.totalTickets} 
          icon={Activity} 
          color="bg-blue-600"
          subtext="جميع البلاغات المسجلة"
          trend="up"
        />
        <StatCard 
          title="بلاغات مفتوحة" 
          value={stats.openTickets} 
          icon={AlertCircle} 
          color="bg-red-600"
          subtext="تحتاج إلى اتخاذ إجراء"
          trend="down"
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
          trend="up"
        />
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-500" />
          الوصول السريع
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <QuickAction 
            title="بلاغ جديد" 
            desc="تسجيل عطل"
            icon={PlusCircle} 
            color="bg-blue-500" 
            onClick={() => navigate('/tickets')} 
          />
          {(profile?.role === 'admin' || profile?.role === 'manager') && (
            <QuickAction 
              title="إضافة أصل" 
              desc="معدة جديدة"
              icon={Wrench} 
              color="bg-amber-500" 
              onClick={() => navigate('/assets')} 
            />
          )}
          {profile?.role === 'admin' && (
            <QuickAction 
              title="إضافة موظف" 
              desc="مستخدم جديد"
              icon={Users} 
              color="bg-emerald-500" 
              onClick={() => navigate('/users')} 
            />
          )}
          {(profile?.role === 'admin' || profile?.role === 'technician') && (
            <QuickAction 
              title="المخزون" 
              desc="قطع الغيار"
              icon={Package} 
              color="bg-indigo-500" 
              onClick={() => navigate('/inventory')} 
            />
          )}
          {profile?.role === 'admin' && (
            <QuickAction 
              title="محرر النظام" 
              desc="تخصيص"
              icon={FileText} 
              color="bg-slate-500" 
              onClick={() => navigate('/schema-editor')} 
            />
          )}
          {(profile?.role === 'admin' || profile?.role === 'manager') && (
            <QuickAction 
              title="التقارير" 
              desc="التحليلات"
              icon={BarChart3} 
              color="bg-rose-500" 
              onClick={() => navigate('/reports')} 
            />
          )}
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tickets by Status Pie Chart */}
        <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col h-[420px]">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-white font-bold flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-blue-500" />
              توزيع البلاغات
            </h3>
            <button className="text-slate-500 hover:text-white transition-colors">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
          <div className="relative w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.ticketsByStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {(chartData.ticketsByStatus || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Text */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none pb-8">
              <span className="text-3xl font-bold text-white block">{stats.totalTickets}</span>
              <span className="text-xs text-slate-400">بلاغ كلي</span>
            </div>
          </div>
        </div>

        {/* Tickets by Priority Bar Chart */}
        <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col h-[420px] lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-white font-bold flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-500" />
              البلاغات حسب الأولوية
            </h3>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-slate-800 rounded-lg text-xs text-slate-400">شهري</span>
              <span className="px-3 py-1 bg-blue-600 rounded-lg text-xs text-white">سنوي</span>
            </div>
          </div>
          <div className="relative w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.ticketsByPriority} barSize={60}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                   cursor={{fill: '#1e293b', opacity: 0.4}}
                   contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                   itemStyle={{ color: '#f8fafc' }}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]}>
                  {(chartData.ticketsByPriority || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={
                      index === 3 ? '#ef4444' : // Critical
                      index === 2 ? '#f97316' : // High
                      index === 1 ? '#3b82f6' : // Medium
                      '#64748b' // Low
                    } />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Secondary Stats & Assets Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 shadow-xl flex items-center justify-between relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-900/10 to-transparent pointer-events-none" />
            <div className="flex items-center gap-5 relative z-10">
              <div className="p-4 bg-slate-800 rounded-2xl text-blue-400 border border-slate-700/50">
                <Building2 className="w-8 h-8" />
              </div>
              <div>
                <p className="text-slate-400 text-sm font-medium">إجمالي الفروع</p>
                <h3 className="text-3xl font-bold text-white mt-1">{loading ? '-' : stats.totalBranches}</h3>
              </div>
            </div>
            <div className="h-16 w-px bg-slate-800"></div>
            <div className="flex items-center gap-5 relative z-10">
              <div className={`p-4 bg-slate-800 rounded-2xl border border-slate-700/50 ${profile?.role === 'technician' ? 'text-emerald-400' : 'text-amber-400'}`}>
                {profile?.role === 'technician' ? <CheckCircle className="w-8 h-8" /> : <Wrench className="w-8 h-8" />}
              </div>
              <div>
                <p className="text-slate-400 text-sm font-medium">{profile?.role === 'technician' ? 'مهامي الحالية' : 'إجمالي الأصول'}</p>
                <h3 className="text-3xl font-bold text-white mt-1">{loading ? '-' : (profile?.role === 'technician' ? stats.myTasks : stats.totalAssets)}</h3>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-900 to-slate-900 p-8 rounded-3xl border border-blue-800/50 shadow-xl flex flex-col justify-center relative overflow-hidden h-[200px]">
            <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-10 translate-y-10">
              <TrendingUp className="w-48 h-48 text-white" />
            </div>
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay"></div>
            
            <h3 className="text-xl font-bold text-white mb-2 relative z-10 flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-300" />
              مؤشر الأداء العام
            </h3>
            <p className="text-blue-100 text-sm relative z-10 mb-6 max-w-xs leading-relaxed">
              نسبة إغلاق البلاغات الحالية هي 
              <span className="font-bold text-white text-lg mx-1">
                {stats.totalTickets > 0 ? Math.round((stats.closedTickets / stats.totalTickets) * 100) : 0}%
              </span>
              مما يشير إلى أداء {((stats.closedTickets / stats.totalTickets) > 0.7) ? 'ممتاز' : 'جيد'} للفريق.
            </p>
            <div className="w-full bg-black/30 rounded-full h-3 relative z-10 backdrop-blur-sm overflow-hidden">
              <div 
                className="bg-gradient-to-r from-blue-400 to-emerald-400 h-3 rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(59,130,246,0.5)]" 
                style={{ width: `${stats.totalTickets > 0 ? (stats.closedTickets / stats.totalTickets) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Assets by Status Pie Chart */}
        <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col h-[320px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-bold flex items-center gap-2">
              <Wrench className="w-5 h-5 text-amber-500" />
              حالة الأصول والمعدات
            </h3>
          </div>
          <div className="relative w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.assetsByStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {(chartData.assetsByStatus || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle"/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Map Section */}
      <div className="space-y-4">
        <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-blue-500" />
          التوزيع الجغرافي للبلاغات النشطة
        </h3>
        <TicketMap />
      </div>

      {/* Recent Activity Table */}
      <div className="bg-slate-900/50 backdrop-blur-sm rounded-3xl border border-slate-800 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-800/50 flex items-center justify-between">
          <h3 className="text-white font-bold flex items-center gap-2 text-lg">
            <Activity className="w-5 h-5 text-blue-500" />
            {profile?.role === 'technician' ? 'مهامي المسندة' : 'آخر البلاغات المسجلة'}
          </h3>
          <button onClick={() => navigate('/tickets')} className="text-blue-400 text-sm hover:text-blue-300 font-medium transition-colors flex items-center gap-1">
            عرض الكل
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-slate-950/50 text-slate-400 text-xs uppercase font-bold tracking-wider">
              <tr>
                <th className="px-6 py-5">البلاغ</th>
                <th className="px-6 py-5">الفرع</th>
                <th className="px-6 py-5">الحالة</th>
                <th className="px-6 py-5">الأولوية</th>
                <th className="px-6 py-5">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <Activity className="w-6 h-6 animate-spin text-blue-500" />
                      <span>جاري التحميل...</span>
                    </div>
                  </td>
                </tr>
              ) : (
                (recentTickets || []).map((ticket: any) => (
                  <tr 
                    key={ticket.id} 
                    className="hover:bg-slate-800/30 transition-colors cursor-pointer group"
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 group-hover:bg-blue-900/20 group-hover:text-blue-400 transition-colors">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-slate-200 text-sm font-bold group-hover:text-blue-400 transition-colors">{ticket.title || `بلاغ #${ticket.ticket_number || ticket.id.slice(0, 8)}`}</div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">#{ticket.ticket_number}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-sm font-medium">{ticket.branches?.name || '-'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                        ticket.status === 'open' ? 'bg-red-900/20 text-red-400 border-red-900/30' :
                        ticket.status === 'in_progress' ? 'bg-amber-900/20 text-amber-400 border-amber-900/30' :
                        ticket.status === 'resolved' ? 'bg-emerald-900/20 text-emerald-400 border-emerald-900/30' :
                        'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {ticket.status === 'open' ? 'مفتوح' : 
                         ticket.status === 'in_progress' ? 'قيد التنفيذ' : 
                         ticket.status === 'resolved' ? 'تم الحل' : 'مغلق'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          ticket.priority === 'critical' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]' :
                          ticket.priority === 'high' ? 'bg-orange-500' :
                          ticket.priority === 'medium' ? 'bg-blue-500' :
                          'bg-slate-500'
                        }`} />
                        <span className="font-medium">
                          {ticket.priority === 'critical' ? 'حرج' : ticket.priority === 'high' ? 'عالي' : ticket.priority === 'medium' ? 'متوسط' : 'منخفض'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs font-medium">{format(new Date(ticket.created_at), 'dd MMM yyyy', { locale: ar })}</td>
                  </tr>
                ))
              )}
              {!loading && recentTickets.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-2">
                        <FileText className="w-6 h-6 text-slate-600" />
                      </div>
                      <p>لا توجد بلاغات مسجلة حتى الآن</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

