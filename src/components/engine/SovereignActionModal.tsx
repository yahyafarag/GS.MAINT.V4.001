import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { supabase } from '../../lib/supabase';
import { FormConfig, FormField } from '../../types';
import { useGeoLocation } from '../../hooks/useGeoLocation';
import { Loader2, MapPin, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SovereignActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableName: string;
  formConfig: FormConfig;
  onSuccess: () => void;
  initialData?: any;
  insertRecord: (data: any) => Promise<{ success: boolean; error?: string }>;
  updateRecord: (id: string, data: any) => Promise<{ success: boolean; error?: string }>;
}

export default function SovereignActionModal({ 
  isOpen, 
  onClose, 
  tableName, 
  formConfig, 
  onSuccess,
  initialData,
  insertRecord,
  updateRecord
}: SovereignActionModalProps) {
  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm();
  const { latitude, longitude, error: geoError, loading: geoLoading, getLocation } = useGeoLocation();
  const { user } = useAuth();
  const [dynamicOptions, setDynamicOptions] = useState<Record<string, any[]>>({});

  useEffect(() => {
    if (isOpen) {
      if (tableName === 'tickets' && !initialData) {
        getLocation();
      }
      fetchDynamicOptions();
      
      if (initialData) {
        Object.keys(initialData).forEach(key => {
          setValue(key, initialData[key]);
        });
      } else {
        reset();
      }
    }
  }, [isOpen, tableName, formConfig, initialData]);

  const fetchDynamicOptions = async () => {
    const options: Record<string, any[]> = {};
    for (const field of formConfig.fields) {
      if (field.type === 'select' && field.dataSource) {
        try {
          const { data, error } = await supabase
            .from(field.dataSource)
            .select('*'); 
          
          if (!error && data) {
            options[field.key] = data;
          }
        } catch (err) {
          console.error(`Error fetching dynamic options for ${field.key}:`, err);
        }
      }
    }
    setDynamicOptions(options);
  };

  const onSubmit = async (data: any) => {
    try {
      // Inject Geo-Location for Tickets (Create Mode Only)
      if (tableName === 'tickets' && !initialData) {
        if (!latitude || !longitude) {
          alert('يجب تفعيل الموقع الجغرافي لتسجيل بلاغ جديد');
          getLocation();
          return;
        }
        data.reported_lat = latitude;
        data.reported_lng = longitude;
        data.created_by = user?.id;
        // In a real scenario, we would fetch the user's branch_id here
        // data.branch_id = user?.branch_id
      }

      let result;
      if (initialData) {
        result = await updateRecord(initialData.id, data);
      } else {
        result = await insertRecord(data);
      }

      if (!result.success) throw new Error(result.error);

      onSuccess();
    } catch (error: any) {
      console.error('Submission Error:', error);
      alert('حدث خطأ أثناء الحفظ: ' + error.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto border border-slate-800">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900 sticky top-0 z-10">
          <h3 className="text-lg font-bold text-white">
            {initialData ? 'تعديل السجل' : 'إضافة سجل جديد'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {formConfig.fields.map((field: FormField) => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                {field.label} {field.required && <span className="text-red-400">*</span>}
              </label>
              
              {field.type === 'textarea' ? (
                <textarea
                  {...register(field.key, { required: field.required })}
                  placeholder={field.placeholder}
                  className="w-full px-4 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all min-h-[100px] placeholder:text-slate-600"
                />
              ) : field.type === 'select' ? (
                <select
                  {...register(field.key, { required: field.required })}
                  className="w-full px-4 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="">اختر...</option>
                  {field.dataSource && dynamicOptions[field.key] ? (
                    dynamicOptions[field.key].map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name_ar || opt.name || opt.title || opt.id}
                      </option>
                    ))
                  ) : (
                    field.options?.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))
                  )}
                </select>
              ) : field.type === 'boolean' ? (
                 <div className="flex items-center gap-2">
                    <input 
                        type="checkbox"
                        {...register(field.key)}
                        className="w-5 h-5 rounded border-slate-700 bg-slate-950 text-blue-500 focus:ring-blue-500 focus:ring-offset-slate-900"
                    />
                    <span className="text-sm text-slate-400">تفعيل / نعم</span>
                 </div>
              ) : (
                <input
                  type={field.type}
                  {...register(field.key, { required: field.required })}
                  placeholder={field.placeholder}
                  className="w-full px-4 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder:text-slate-600"
                />
              )}
              {errors[field.key] && <span className="text-xs text-red-400">هذا الحقل مطلوب</span>}
            </div>
          ))}

          {/* Geo-Location Status for Tickets */}
          {tableName === 'tickets' && !initialData && (
            <div className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
              geoError ? 'bg-red-900/20 text-red-400 border border-red-900/50' : 
              latitude ? 'bg-emerald-900/20 text-emerald-400 border border-emerald-900/50' : 
              'bg-blue-900/20 text-blue-400 border border-blue-900/50'
            }`}>
              {geoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
              <span>
                {geoError ? geoError : 
                 latitude ? `تم تحديد الموقع: ${latitude.toFixed(4)}, ${longitude?.toFixed(4)}` : 
                 'جاري تحديد موقعك الجغرافي...'}
              </span>
            </div>
          )}

          <div className="pt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting || (tableName === 'tickets' && !initialData && !latitude)}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (initialData ? 'تحديث البيانات' : 'حفظ البيانات')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors border border-slate-700"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
