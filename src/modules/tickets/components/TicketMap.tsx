import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { supabase } from '@/src/shared/lib/supabase';
import { Loader2, MapPin, AlertCircle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

// Fix for default marker icons in Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface TicketLocation {
  id: string;
  ticket_number: string;
  title: string;
  reported_lat: number;
  reported_lng: number;
  status: string;
  priority: string;
  branch_name: string;
}

export default function TicketMap() {
  const [tickets, setTickets] = useState<TicketLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOpenTickets();
  }, []);

  const fetchOpenTickets = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tickets')
        .select('id, ticket_number, title, reported_lat, reported_lng, status, priority, branches(name, latitude, longitude, branch_lat, branch_lng)')
        .neq('status', 'closed');

      if (error) throw error;
      
      const formattedTickets = (data || []).map((t: any) => {
        const branch = Array.isArray(t.branches) ? t.branches[0] : t.branches;
        const lat = t.reported_lat || branch?.latitude || branch?.branch_lat;
        const lng = t.reported_lng || branch?.longitude || branch?.branch_lng;
        
        return {
          ...t,
          reported_lat: lat,
          reported_lng: lng,
          branch_name: branch?.name || 'فرع غير معروف'
        };
      }).filter(t => t.reported_lat && t.reported_lng);

      setTickets(formattedTickets);
    } catch (err: any) {
      console.error('Error fetching ticket locations:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[400px] w-full bg-slate-900/50 rounded-3xl border border-slate-800 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <p className="text-slate-400 text-sm">جاري تحميل خريطة البلاغات...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-[400px] w-full bg-red-900/10 rounded-3xl border border-red-900/20 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertCircle className="w-8 h-8 text-red-500" />
          <p className="text-red-400 text-sm font-medium">خطأ في تحميل الخريطة: {error}</p>
        </div>
      </div>
    );
  }

  // Cairo coordinates as default center
  const center: [number, number] = [30.0444, 31.2357];

  return (
    <div className="h-[500px] w-full bg-slate-900/50 rounded-3xl border border-slate-800 overflow-hidden relative shadow-xl group">
      <div className="absolute top-4 right-4 z-[1000] bg-slate-900/90 backdrop-blur-md border border-slate-700 px-4 py-2 rounded-2xl shadow-2xl">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          <span className="text-white text-xs font-bold">{tickets.length} بلاغ نشط على الخريطة</span>
        </div>
      </div>

      <MapContainer 
        center={center} 
        zoom={6} 
        style={{ height: '100%', width: '100%', background: '#0f172a' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={50}
        >
          {tickets.map((ticket) => (
            <Marker 
              key={ticket.id} 
              position={[ticket.reported_lat, ticket.reported_lng]}
            >
              <Popup className="custom-popup">
                <div className="p-1 min-w-[180px] text-right" dir="rtl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">#{ticket.ticket_number}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      ticket.priority === 'critical' ? 'bg-red-500/20 text-red-400' :
                      ticket.priority === 'high' ? 'bg-orange-500/20 text-orange-400' :
                      'bg-blue-500/20 text-blue-400'
                    }`}>
                      {ticket.priority}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mb-1">{ticket.title}</h4>
                  <p className="text-xs text-slate-600 flex items-center gap-1 mb-3">
                    <MapPin className="w-3 h-3" />
                    {ticket.branch_name}
                  </p>
                  <Link 
                    to={`/tickets/${ticket.id}`}
                    className="flex items-center justify-center gap-2 w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors"
                  >
                    عرض التفاصيل
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}
