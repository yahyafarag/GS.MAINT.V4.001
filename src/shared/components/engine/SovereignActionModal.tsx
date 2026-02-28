import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { supabase } from '@/src/shared/lib/supabase';
import { FormConfig, FormField } from '@/src/shared/types';
import { useGeoLocation } from '@/src/shared/hooks/useGeoLocation';
import { Loader2, MapPin, X } from 'lucide-react';
import { useAuth } from '@/src/modules/auth/context/AuthContext';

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
      if (formConfig.requires_location && !initialData) {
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
      // Inject Geo-Location (Create Mode Only)
      if (formConfig.requires_location && !initialData) {
        if (!latitude || !longitude) {
          const proceed = confirm('لم يتم تحديد الموقع الجغرافي. هل تريد المتابعة بدون إحداثيات؟');
          if (!proceed) return;
          
          // Fallback to 0,0 if user proceeds without GPS
          data.reported_lat = 0;
          data.reported_lng = 0;
        } else {
          data.reported_lat = latitude;
          data.reported_lng = longitude;
        }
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

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {formConfig.fields.map((field: FormField) => (
              <div key={field.key} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                
                {field.type === 'textarea' ? (
                  <textarea
                    {...register(field.key, { required: field.required })}
                    placeholder={field.placeholder}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all min-h-[100px] placeholder:text-slate-600"
                  />
                ) : field.type === 'select' ? (
                  <div className="relative">
                    <select
                      {...register(field.key, { required: field.required })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all appearance-none"
                    >
                      <option value="">اختر {field.label}...</option>
                      {field.dataSource && dynamicOptions[field.key] ? (
                        (dynamicOptions[field.key] || []).map(opt => (
                          <option key={opt.id} value={opt.id}>
                            {field.dataLabel ? opt[field.dataLabel] : (opt.name_ar || opt.name || opt.title || opt.full_name || opt.id)}
                          </option>
                        ))
                      ) : (
                        (field.options || []).map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))
                      )}
                    </select>
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                  </div>
                ) : field.type === 'boolean' ? (
                   <label className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 cursor-pointer hover:border-slate-700 transition-colors">
                      <div className="relative">
                        <input 
                            type="checkbox"
                            {...register(field.key)}
                            className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-slate-800 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white"></div>
                      </div>
                      <span className="text-sm text-slate-400 select-none">تفعيل {field.label}</span>
                   </label>
                ) : (
                  <input
                    type={field.type}
                    {...register(field.key, { required: field.required })}
                    placeholder={field.placeholder}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-600"
                  />
                )}
                {errors[field.key] && <span className="text-xs text-red-400 mt-1 block">هذا الحقل مطلوب</span>}
              </div>
            ))}
          </div>

          {/* Geo-Location Status */}
          {formConfig.requires_location && !initialData && (
            <div className={`p-3 rounded-lg text-xs flex items-center justify-between ${
              geoError ? 'bg-red-900/20 text-red-400 border border-red-900/50' : 
              latitude ? 'bg-emerald-900/20 text-emerald-400 border border-emerald-900/50' : 
              'bg-blue-900/20 text-blue-400 border border-blue-900/50'
            }`}>
              <div className="flex items-center gap-2">
                {geoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                <span>
                  {geoError ? geoError : 
                   latitude ? `تم تحديد الموقع: ${latitude.toFixed(4)}, ${longitude?.toFixed(4)}` : 
                   'جاري تحديد موقعك الجغرافي...'}
                </span>
              </div>
              {(geoError || !latitude) && !geoLoading && (
                <button 
                  type="button" 
                  onClick={getLocation}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors"
                >
                  إعادة محاولة
                </button>
              )}
            </div>
          )}

          <div className="pt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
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
