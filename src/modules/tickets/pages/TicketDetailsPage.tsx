import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/src/shared/lib/supabase';
import { useAuth } from '@/src/modules/auth/context/AuthContext';
import { useGeoLocation } from '@/src/shared/hooks/useGeoLocation';
import { 
  Loader2, MapPin, Clock, CheckCircle2, AlertTriangle, 
  ArrowRight, Play, CheckSquare, Star, Package, Plus, Trash2 
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';

export default function TicketDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { latitude, longitude, getLocation, loading: geoLoading } = useGeoLocation();
  
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [rating, setRating] = useState(5);
  const [parts, setParts] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState('');
  const [itemQuantity, setItemQuantity] = useState(1);

  useEffect(() => {
    fetchTicketDetails();
    fetchParts();
    fetchInventory();
    getLocation(); // Pre-fetch location for actions

    const channel = supabase
      .channel(`ticket-details-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tickets', filter: `id=eq.${id}` },
        () => {
           fetchTicketDetails();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_transactions', filter: `ticket_id=eq.${id}` },
        () => {
           fetchParts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const fetchInventory = async () => {
    const { data } = await supabase.from('inventory').select('*').gt('quantity', 0);
    if (data) setInventory(data);
  };

  const fetchParts = async () => {
    try {
      const { data, error } = await supabase
        .from('inventory_transactions')
        .select(`
          *,
          inventory(*)
        `)
        .eq('ticket_id', id);
      
      if (error) throw error;
      if (data) setParts(data);
    } catch (err) {
      console.error('Error fetching parts:', err);
    }
  };

  const handleAddPart = async () => {
    if (!selectedItem || itemQuantity < 1) return;
    setProcessing(true);
    try {
      const { data, error } = await supabase.rpc('process_inventory_transaction', {
        p_ticket_id: id,
        p_item_id: selectedItem,
        p_quantity: itemQuantity,
        p_technician_id: profile.id
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      setSelectedItem('');
      setItemQuantity(1);
      fetchParts();
      fetchInventory();
      toast.success('تم إضافة القطعة بنجاح');
    } catch (err: any) {
      toast.error('خطأ في إضافة القطعة: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDeletePart = async (part: any) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه القطعة؟')) return;
    setProcessing(true);
    try {
      const { data, error } = await supabase.rpc('reverse_inventory_transaction', {
        p_transaction_id: part.id
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      fetchParts();
      fetchInventory();
      toast.success('تم إرجاع القطعة للمخزون');
    } catch (err: any) {
      toast.error('خطأ في الحذف: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const fetchTicketDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          *,
          branches (name, latitude, longitude),
          maintenance_assets (name, serial_number),
          fault_categories (name, priority, priority_level)
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      setTicket(data);
    } catch (err) {
      console.error(err);
      toast.error('تعذر تحميل تفاصيل البلاغ');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    // Geo-Tagging Logic with Fallback
    const locationData = (latitude && longitude) 
      ? { lat: latitude, lng: longitude } 
      : { lat: null, lng: null };

    if (!locationData.lat) {
      toast.warning('تعذر تحديد الموقع، سيتم تسجيل العملية بدون إحداثيات.');
    }

    setProcessing(true);
    try {
      const updates: any = { status: newStatus };
      
      if (newStatus === 'in_progress') {
        updates.started_at = new Date().toISOString();
        updates.started_lat = locationData.lat;
        updates.started_lng = locationData.lng;
      } else if (newStatus === 'resolved') {
        updates.resolved_at = new Date().toISOString();
        updates.resolved_lat = locationData.lat;
        updates.resolved_lng = locationData.lng;
      } else if (newStatus === 'closed') {
        updates.closed_at = new Date().toISOString();
        updates.rating = rating;
      }

      const { error } = await supabase
        .from('tickets')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      
      // Optimistic Update
      setTicket((prev: any) => ({ ...prev, status: newStatus, ...updates }));
      toast.success('تم تحديث حالة البلاغ بنجاح');
      
      await fetchTicketDetails();
    } catch (err: any) {
      toast.error('حدث خطأ: ' + err.message);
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
          {/* Timeline */}
          <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
            <h3 className="font-bold text-lg mb-6 text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              الجدول الزمني للبلاغ
            </h3>
            <div className="relative pr-8 space-y-8 before:absolute before:right-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
              <div className="relative">
                <div className="absolute -right-[23px] top-1 w-4 h-4 rounded-full bg-blue-600 border-4 border-slate-900 z-10"></div>
                <div>
                  <p className="text-sm font-bold text-white">تم فتح البلاغ</p>
                  <p className="text-xs text-slate-500 mt-1">{format(new Date(ticket.created_at), 'dd MMM yyyy - hh:mm a', { locale: ar })}</p>
                </div>
              </div>

              {ticket.started_at && (
                <div className="relative">
                  <div className="absolute -right-[23px] top-1 w-4 h-4 rounded-full bg-amber-500 border-4 border-slate-900 z-10"></div>
                  <div>
                    <p className="text-sm font-bold text-white">بدء العمل الميداني</p>
                    <p className="text-xs text-slate-500 mt-1">{format(new Date(ticket.started_at), 'dd MMM yyyy - hh:mm a', { locale: ar })}</p>
                    {ticket.started_lat && (
                      <p className="text-[10px] text-emerald-500 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> تم التحقق من الموقع
                      </p>
                    )}
                  </div>
                </div>
              )}

              {ticket.resolved_at && (
                <div className="relative">
                  <div className="absolute -right-[23px] top-1 w-4 h-4 rounded-full bg-emerald-500 border-4 border-slate-900 z-10"></div>
                  <div>
                    <p className="text-sm font-bold text-white">إتمام الإصلاح</p>
                    <p className="text-xs text-slate-500 mt-1">{format(new Date(ticket.resolved_at), 'dd MMM yyyy - hh:mm a', { locale: ar })}</p>
                    {ticket.resolved_lat && (
                      <p className="text-[10px] text-emerald-500 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> تم التحقق من الموقع عند الانتهاء
                      </p>
                    )}
                  </div>
                </div>
              )}

              {ticket.closed_at && (
                <div className="relative">
                  <div className="absolute -right-[23px] top-1 w-4 h-4 rounded-full bg-slate-500 border-4 border-slate-900 z-10"></div>
                  <div>
                    <p className="text-sm font-bold text-white">إغلاق البلاغ نهائياً</p>
                    <p className="text-xs text-slate-500 mt-1">{format(new Date(ticket.closed_at), 'dd MMM yyyy - hh:mm a', { locale: ar })}</p>
                    <div className="flex gap-0.5 mt-1">
                      {[...Array(ticket.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
            <h3 className="font-bold text-lg mb-4 text-white border-b border-slate-800 pb-2 flex items-center gap-2">
              <Package className="w-5 h-5 text-emerald-500" />
              قطع الغيار المستخدمة
            </h3>
            
            {ticket.status !== 'closed' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <div className="md:col-span-1">
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">الصنف</label>
                  <select 
                    value={selectedItem}
                    onChange={(e) => setSelectedItem(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                  >
                    <option value="">اختر قطعة...</option>
                    {inventory.map(item => (
                      <option key={item.id} value={item.id}>{item.name || 'صنف بدون اسم'} ({item.quantity} متوفر)</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">الكمية</label>
                  <input 
                    type="number" 
                    min="1"
                    value={itemQuantity}
                    onChange={(e) => setItemQuantity(parseInt(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex items-end">
                  <button 
                    onClick={handleAddPart}
                    disabled={processing || !selectedItem}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    إضافة
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {(parts || []).length === 0 ? (
                <p className="text-center py-4 text-slate-500 text-sm italic">لم يتم تسجيل قطع غيار بعد</p>
              ) : (
                (parts || []).map(part => (
                  <div key={part.id} className="flex items-center justify-between bg-slate-800/30 p-3 rounded-xl border border-slate-800 group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center text-slate-400">
                        <Package className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">
                          {part.inventory?.name || 'صنف غير معروف'}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          الكمية: {part.quantity} | السعر: {part.inventory?.unit_price || 0} ج.م
                        </p>
                      </div>
                    </div>
                    {ticket.status !== 'closed' && (
                      <button 
                        onClick={() => handleDeletePart(part)}
                        className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
              {parts.length > 0 && (
                <div className="pt-4 border-t border-slate-800 flex justify-between items-center px-2">
                  <span className="text-sm text-slate-400">إجمالي تكلفة القطع:</span>
                  <span className="text-lg font-bold text-emerald-400">
                    {(parts || []).reduce((acc, curr) => acc + (curr.quantity * (curr.inventory?.unit_price || 0)), 0).toLocaleString()} ج.م
                  </span>
                </div>
              )}
            </div>
          </div>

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
                    (ticket.priority || ticket.fault_categories?.priority || ticket.fault_categories?.priority_level) === 'critical' ? 'bg-red-900/20 text-red-500' : 'bg-blue-900/20 text-blue-500'
                  }`}>
                    {ticket.priority || ticket.fault_categories?.priority || ticket.fault_categories?.priority_level}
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
                  <p className="font-bold text-white">{ticket.branches?.name || 'فرع غير معروف'}</p>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    {(ticket.branches?.latitude || 0).toFixed(4)}, {(ticket.branches?.longitude || 0).toFixed(4)}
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
