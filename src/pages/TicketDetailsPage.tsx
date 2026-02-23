import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useGeoLocation } from '../hooks/useGeoLocation';
import { 
  Loader2, MapPin, Clock, CheckCircle2, AlertTriangle, 
  ArrowRight, Play, CheckSquare, Star 
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function TicketDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { latitude, longitude, getLocation, loading: geoLoading } = useGeoLocation();
  
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [rating, setRating] = useState(5);

  useEffect(() => {
    fetchTicketDetails();
    getLocation(); // Pre-fetch location for actions
  }, [id]);

  const fetchTicketDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          *,
          branches (name, latitude, longitude),
          maintenance_assets (name, serial_number),
          fault_categories (name, priority_level)
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      setTicket(data);
    } catch (err) {
      console.error(err);
      alert('تعذر تحميل تفاصيل البلاغ');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!latitude || !longitude) {
      alert('يرجى تفعيل الموقع الجغرافي أولاً');
      getLocation();
      return;
    }

    setProcessing(true);
    try {
      const updates: any = { status: newStatus };
      
      // Geo-Tagging Logic
      if (newStatus === 'in_progress') {
        updates.started_at = new Date().toISOString();
        updates.started_lat = latitude;
        updates.started_lng = longitude;
      } else if (newStatus === 'resolved') {
        updates.resolved_at = new Date().toISOString();
        updates.resolved_lat = latitude;
        updates.resolved_lng = longitude;
      } else if (newStatus === 'closed') {
        updates.closed_at = new Date().toISOString();
        updates.rating = rating;
      }

      const { error } = await supabase
        .from('tickets')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchTicketDetails();
    } catch (err: any) {
      alert('حدث خطأ: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-500" /></div>;
  if (!ticket) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-red-900/20 text-red-400 border-red-900/30';
      case 'in_progress': return 'bg-amber-900/20 text-amber-400 border-amber-900/30';
      case 'resolved': return 'bg-emerald-900/20 text-emerald-400 border-emerald-900/30';
      case 'closed': return 'bg-slate-800 text-slate-400 border-slate-700';
      default: return 'bg-slate-800';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/tickets')} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <ArrowRight className="w-5 h-5 text-slate-400" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">بلاغ #{ticket.ticket_number}</h1>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(ticket.status)}`}>
                {ticket.status === 'open' ? 'مفتوح' : 
                 ticket.status === 'in_progress' ? 'قيد التنفيذ' : 
                 ticket.status === 'resolved' ? 'تم الحل' : 'مغلق'}
              </span>
            </div>
            <p className="text-slate-400 mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {format(new Date(ticket.created_at), 'dd MMMM yyyy - hh:mm a', { locale: ar })}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
            <h3 className="font-bold text-lg mb-4 text-white border-b border-slate-800 pb-2">تفاصيل العطل</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-500 uppercase font-bold">العنوان</label>
                <p className="text-slate-200 font-medium text-lg">{ticket.title}</p>
              </div>
              <div>
                <label className="text-xs text-slate-500 uppercase font-bold">الوصف</label>
                <p className="text-slate-300 leading-relaxed bg-slate-800 p-4 rounded-xl border border-slate-700 mt-1">
                  {ticket.description}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500 uppercase font-bold">التصنيف</label>
                  <p className="text-slate-200">{ticket.fault_categories?.name}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500 uppercase font-bold">الأولوية</label>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-bold ${
                    ticket.priority === 'critical' ? 'bg-red-900/20 text-red-500' : 'bg-blue-900/20 text-blue-500'
                  }`}>
                    {ticket.priority}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Zone */}
          <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
            <h3 className="font-bold text-lg mb-4 text-white">إجراءات العمل</h3>
            
            {ticket.status === 'open' && (
              <button 
                onClick={() => handleStatusChange('in_progress')}
                disabled={processing || geoLoading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/20"
              >
                {processing ? <Loader2 className="animate-spin" /> : <Play className="w-5 h-5" />}
                بدء العمل (تسجيل حضور)
              </button>
            )}

            {ticket.status === 'in_progress' && (
              <button 
                onClick={() => handleStatusChange('resolved')}
                disabled={processing || geoLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-900/20"
              >
                {processing ? <Loader2 className="animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                إتمام الإصلاح (تسجيل انصراف)
              </button>
            )}

            {ticket.status === 'resolved' && (
              <div className="space-y-4">
                <div className="bg-amber-900/20 p-4 rounded-xl border border-amber-900/30 text-amber-400 text-sm">
                  <AlertTriangle className="w-4 h-4 inline ml-2" />
                  يرجى تقييم جودة الإصلاح لإغلاق البلاغ نهائياً.
                </div>
                <div className="flex justify-center gap-2 py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} onClick={() => setRating(star)} className="transition-transform hover:scale-110">
                      <Star className={`w-8 h-8 ${star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} />
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => handleStatusChange('closed')}
                  disabled={processing}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                >
                  {processing ? <Loader2 className="animate-spin" /> : <CheckSquare className="w-5 h-5" />}
                  اعتماد وإغلاق نهائي
                </button>
              </div>
            )}

            {ticket.status === 'closed' && (
              <div className="text-center py-6 text-slate-400 bg-slate-800/50 rounded-xl border border-slate-800 border-dashed">
                <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500 mb-2" />
                <p className="font-medium">تم إغلاق هذا البلاغ بنجاح</p>
                <div className="flex justify-center gap-1 mt-2">
                  {[...Array(ticket.rating || 5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
            <h3 className="font-bold text-sm text-slate-500 uppercase mb-4">الموقع والأصل</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-900/20 text-blue-400 rounded-lg">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-white">{ticket.branches?.name}</p>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    {ticket.branches?.latitude?.toFixed(4)}, {ticket.branches?.longitude?.toFixed(4)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-4 border-t border-slate-800">
                <div className="p-2 bg-purple-900/20 text-purple-400 rounded-lg">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-white">{ticket.maintenance_assets?.name}</p>
                  <p className="text-xs text-slate-500 mt-1">S/N: {ticket.maintenance_assets?.serial_number}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
