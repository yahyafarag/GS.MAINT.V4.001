import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2, CheckCircle, AlertTriangle, Database, Wrench } from 'lucide-react';

export default function SeedPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string[]>([]);

  const addLog = (msg: string) => setStatus(prev => [...prev, msg]);

  const fixAdminAccount = async () => {
    setLoading(true);
    setStatus([]);
    addLog('🔧 بدء عملية إصلاح حساب الأدمن...');

    try {
      const email = '123@fsc.local';
      const password = '123';

      // 1. Try to Sign Up first
      addLog('👤 محاولة إنشاء حساب المصادقة...');
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      let userId = signUpData.user?.id;

      if (signUpError) {
        if (signUpError.message.includes('already registered')) {
          addLog('ℹ️ الحساب موجود مسبقاً في قائمة المستخدمين.');
          // Try to sign in to get the ID
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password
          });
          
          if (signInError) {
            addLog('❌ فشل تسجيل الدخول بكلمة المرور 123. قد تكون كلمة المرور مختلفة.');
            addLog('⚠️ الحل: اذهب لـ Supabase -> Authentication واحذف المستخدم 123@fsc.local ثم حاول هنا مرة أخرى.');
            throw signInError;
          }
          
          userId = signInData.user?.id;
          addLog('✅ تم تسجيل الدخول بنجاح والحصول على المعرف.');
        } else {
          throw signUpError;
        }
      } else {
        addLog('✅ تم إنشاء حساب المصادقة بنجاح.');
      }

      if (!userId) throw new Error('لا يوجد معرف مستخدم (User ID).');

      // 2. Fix Profile Link
      addLog('📄 فحص جدول الموظفين (Profiles)...');
      
      // Check if profile exists
      const { data: profileData } = await supabase.from('profiles').select('*').eq('id', userId).single();
      
      if (profileData) {
        addLog('ℹ️ ملف الموظف موجود بالفعل.');
        if (profileData.employee_code !== '123') {
           addLog('⚠️ تنبيه: كود الموظف المسجل ليس 123. جاري التحديث...');
           await supabase.from('profiles').update({ employee_code: '123', role: 'admin' }).eq('id', userId);
           addLog('✅ تم تصحيح كود الموظف.');
        }
      } else {
        addLog('➕ ملف الموظف غير موجود. جاري الإنشاء...');
        const { error: insertError } = await supabase.from('profiles').insert({
          id: userId,
          employee_code: '123',
          full_name: 'المدير العام (تم الإصلاح)',
          role: 'admin'
        });
        
        if (insertError) throw insertError;
        addLog('✅ تم إنشاء ملف الموظف بنجاح.');
      }

      addLog('🎉 تم الإصلاح! يمكنك الآن الدخول بـ 123 / 123');

    } catch (err: any) {
      console.error(err);
      addLog(`❌ خطأ: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setLoading(true);
    setStatus([]);
    
    try {
      addLog('🚀 بدء تهيئة النظام الكاملة...');
      
      // Call the fix logic first as part of seeding
      const email = '123@fsc.local';
      const password = '123';
      
      // 1. Auth & Profile (The Fix Logic)
      addLog('👤 معالجة حساب الأدمن...');
      const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
      let userId = authData.user?.id;
      
      if (authError && authError.message.includes('already registered')) {
         const { data: loginData } = await supabase.auth.signInWithPassword({ email, password });
         userId = loginData.user?.id;
      }
      
      if (userId) {
        await supabase.from('profiles').upsert({
          id: userId,
          employee_code: '123',
          full_name: 'المدير العام',
          role: 'admin'
        });
        addLog('✅ حساب الأدمن جاهز.');
      }

      // 2. UI Schemas
      addLog('⚙️ تحديث المخططات...');
      await supabase.from('ui_schemas').upsert([
        {
          table_name: 'tickets',
          list_config: {
            title: "بلاغات الصيانة",
            columns: [
              { key: "ticket_number", label: "رقم البلاغ", "type": "text" },
              { key: "title", label: "العنوان", "type": "text" },
              { key: "status", label: "الحالة", "type": "badge", "variant": "status" },
              { key: "priority", label: "الأولوية", "type": "badge", "variant": "priority" },
              { key: "created_at", label: "تاريخ البلاغ", "type": "date" }
            ]
          },
          form_config: {
            fields: [
              { key: "title", label: "عنوان البلاغ", "type": "text", required: true },
              { key: "branch_id", label: "الفرع", "type": "select", "dataSource": "branches", "required": true },
              { key: "asset_id", label: "الأصل المعطل", "type": "select", "dataSource": "maintenance_assets", "required": true },
              { key: "category_id", label: "نوع العطل", "type": "select", "dataSource": "fault_categories", "required": true },
              { key: "priority", label: "الأولوية", "type": "select", "options": ["low", "medium", "high", "critical"], "required": true },
              { key: "description", label: "وصف العطل", "type": "textarea", required: true }
            ]
          }
        },
        {
          table_name: 'inventory',
          list_config: {
            title: "المخزون وقطع الغيار",
            columns: [
              { key: "item_name", label: "اسم القطعة", "type": "text" },
              { key: "quantity", label: "الكمية المتوفرة", "type": "number" },
              { key: "price", label: "سعر الوحدة", "type": "number" },
              { key: "min_threshold", label: "الحد الأدنى", "type": "number" }
            ]
          },
          form_config: {
            fields: [
              { key: "item_name", label: "اسم القطعة", "type": "text", required: true },
              { key: "quantity", label: "الكمية الأولية", type: "number", required: true },
              { key: "price", label: "السعر", type: "number", required: true },
              { key: "min_threshold", label: "الحد الأدنى للتنبيه", type: "number", required: true }
            ]
          }
        },
        {
          table_name: 'branches',
          list_config: {
            title: "قائمة الفروع",
            columns: [
              { key: "name", label: "اسم الفرع", "type": "text" },
              { key: "brand", label: "العلامة التجارية", "type": "text" },
              { key: "sector", label: "القطاع", "type": "text" },
              { key: "city", label: "المدينة", "type": "text" },
              { key: "governorate", label: "المحافظة", "type": "text" },
              { key: "phone", label: "رقم الهاتف", "type": "text" },
              { key: "created_at", label: "تاريخ الإضافة", "type": "date" }
            ]
          },
          form_config: {
            title: "بيانات الفرع",
            fields: [
              { key: "name", label: "اسم الفرع", "type": "text", required: true },
              { key: "brand", label: "العلامة التجارية", "type": "text" },
              { key: "sector", label: "القطاع", "type": "text" },
              { key: "city", label: "المدينة", "type": "text" },
              { key: "governorate", label: "المحافظة", "type": "text" },
              { key: "address", label: "العنوان", "type": "textarea" },
              { key: "phone", label: "رقم الهاتف", "type": "text" },
              { key: "latitude", label: "دائرة العرض (Lat)", "type": "number" },
              { key: "longitude", label: "خط الطول (Lng)", "type": "number" }
            ]
          }
        },
        {
          table_name: 'profiles',
          list_config: {
            title: "قائمة الموظفين",
            columns: [
              { key: "full_name", label: "الاسم الكامل", "type": "text" },
              { key: "email", label: "البريد الإلكتروني", "type": "text" },
              { key: "role", label: "الدور الوظيفي", "type": "badge", "variant": "status" },
              { key: "branches.name", label: "الفرع", "type": "text" },
              { key: "created_at", label: "تاريخ الانضمام", "type": "date" }
            ]
          },
          form_config: {
            title: "بيانات الموظف",
            fields: [
              { key: "full_name", label: "الاسم الكامل", "type": "text", required: true },
              { key: "role", label: "الدور الوظيفي", "type": "select", "options": ["admin", "manager", "technician"], required: true },
              { key: "branch_id", label: "الفرع", "type": "select", "dataSource": "branches", "dataLabel": "name" }
            ]
          }
        }
      ], { onConflict: 'table_name' });
      addLog('✅ المخططات جاهزة.');

      addLog('🎉 تمت التهيئة بنجاح.');

    } catch (err: any) {
      addLog(`❌ خطأ: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4" dir="rtl">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
        <div className="bg-slate-900 p-6 text-white flex items-center gap-4">
          <Wrench className="w-8 h-8 text-amber-400" />
          <div>
            <h1 className="text-xl font-bold">أدوات الإصلاح والتهيئة</h1>
            <p className="text-slate-400 text-xs">حل مشاكل الدخول والبيانات</p>
          </div>
        </div>

        <div className="p-8 space-y-4">
          
          <button
            onClick={fixAdminAccount}
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-lg shadow-amber-900/20 flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Wrench className="w-6 h-6" />}
            <span>إصلاح حساب الأدمن (123)</span>
          </button>

          <button
            onClick={handleSeed}
            disabled={loading}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            <Database className="w-5 h-5" />
            <span>تهيئة النظام بالكامل (Seed)</span>
          </button>

          <div className="mt-6 space-y-2 max-h-60 overflow-y-auto bg-slate-900 rounded-lg p-4 font-mono text-xs text-green-400">
            {status.length === 0 && <span className="text-slate-500">سجل العمليات سيظهر هنا...</span>}
            {status.map((msg, i) => (
              <div key={i} className={msg.includes('❌') ? 'text-red-400' : msg.includes('⚠️') ? 'text-amber-400' : ''}>
                {msg}
              </div>
            ))}
          </div>
          
          {status.some(s => s.includes('تم الإصلاح') || s.includes('تمت التهيئة')) && (
             <a href="/login" className="block mt-4 text-center text-emerald-600 font-bold hover:underline">
               الذهاب لصفحة تسجيل الدخول ←
             </a>
          )}
        </div>
      </div>
    </div>
  );
}
