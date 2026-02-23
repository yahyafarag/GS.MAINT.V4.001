import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2, Save, Plus, Trash2, RefreshCw, Code, Edit2, Check, X, Eye, Settings, LayoutTemplate, Sparkles } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

interface FieldConfig {
  key: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  options?: string[]; // For select/radio
  dataSource?: string; // For dynamic select
}

export default function SchemaEditorPage() {
  const [schemas, setSchemas] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [currentSchema, setCurrentSchema] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'list' | 'preview'>('editor');
  const [isPredicting, setIsPredicting] = useState(false);

  // New Field State
  const [newField, setNewField] = useState<FieldConfig>({
    key: '',
    label: '',
    type: 'text',
    required: false,
    options: []
  });

  // New Column State
  const [newColumn, setNewColumn] = useState({
    key: '',
    label: '',
    type: 'text',
    variant: 'default'
  });

  // Temp state for options input (comma separated)
  const [optionsInput, setOptionsInput] = useState('');

  useEffect(() => {
    fetchSchemas();
  }, []);

  const fetchSchemas = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('ui_schemas').select('*').order('table_name');
    if (!error && data) {
      setSchemas(data);
      if (data.length > 0 && !selectedTable) {
        selectSchema(data[0]);
      }
    }
    setLoading(false);
  };

  const selectSchema = (schema: any) => {
    setSelectedTable(schema.table_name);
    setCurrentSchema(JSON.parse(JSON.stringify(schema)));
    setEditingField(null);
    setActiveTab('editor');
  };

  const handlePredictAI = async (label: string, isColumn: boolean) => {
    if (!label) {
      alert('يرجى إدخال اسم الحقل (Label) أولاً ليتم تحليله.');
      return;
    }
    setIsPredicting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY });
      const prompt = `
      Analyze the following Arabic database field label: "${label}".
      Predict the best English database column name (snake_case) and the best data type.
      Allowed types for fields: text, number, textarea, date, select, boolean.
      Allowed types for columns: text, number, date, boolean, badge.
      Return ONLY a valid JSON object with keys "key" and "type".
      Example: {"key": "phone_number", "type": "text"}
      `;
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });

      const result = JSON.parse(response.text || '{}');
      
      if (result.key && result.type) {
        if (isColumn) {
          setNewColumn(prev => ({ ...prev, key: result.key, type: result.type }));
        } else {
          setNewField(prev => ({ ...prev, key: result.key, type: result.type }));
        }
      }
    } catch (error) {
      console.error("AI Prediction failed:", error);
      alert("فشل التوقع الذكي. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsPredicting(false);
    }
  };

  const handleAddField = () => {
    if (!newField.key || !newField.label) {
      alert('يرجى إدخال مفتاح الحقل (Key) واسم الحقل (Label)');
      return;
    }

    const fieldToAdd = { ...newField };
    if (fieldToAdd.type === 'select' && optionsInput) {
      fieldToAdd.options = optionsInput.split(',').map(s => s.trim());
    }

    const updatedSchema = { ...currentSchema };
    updatedSchema.form_config.fields.push(fieldToAdd);
    setCurrentSchema(updatedSchema);
    
    setNewField({ key: '', label: '', type: 'text', required: false, options: [] });
    setOptionsInput('');
  };

  const handleRemoveField = (fieldKey: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الحقل؟')) {
      const updatedSchema = { ...currentSchema };
      updatedSchema.form_config.fields = updatedSchema.form_config.fields.filter((f: any) => f.key !== fieldKey);
      setCurrentSchema(updatedSchema);
    }
  };

  const handleUpdateField = (fieldKey: string, updates: Partial<FieldConfig>) => {
    const updatedSchema = { ...currentSchema };
    const fieldIndex = updatedSchema.form_config.fields.findIndex((f: any) => f.key === fieldKey);
    if (fieldIndex !== -1) {
      updatedSchema.form_config.fields[fieldIndex] = { ...updatedSchema.form_config.fields[fieldIndex], ...updates };
      setCurrentSchema(updatedSchema);
    }
  };

  const handleAddColumn = () => {
    if (!newColumn.key || !newColumn.label) {
      alert('يرجى إدخال مفتاح العمود واسم العمود');
      return;
    }
    const updatedSchema = { ...currentSchema };
    if (!updatedSchema.list_config) updatedSchema.list_config = { columns: [] };
    if (!updatedSchema.list_config.columns) updatedSchema.list_config.columns = [];
    
    updatedSchema.list_config.columns.push({ ...newColumn });
    setCurrentSchema(updatedSchema);
    setNewColumn({ key: '', label: '', type: 'text', variant: 'default' });
  };

  const handleRemoveColumn = (colKey: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا العمود؟')) {
      const updatedSchema = { ...currentSchema };
      updatedSchema.list_config.columns = updatedSchema.list_config.columns.filter((c: any) => c.key !== colKey);
      setCurrentSchema(updatedSchema);
    }
  };

  const handleUpdateColumn = (colKey: string, updates: any) => {
    const updatedSchema = { ...currentSchema };
    const colIndex = updatedSchema.list_config.columns.findIndex((c: any) => c.key === colKey);
    if (colIndex !== -1) {
      updatedSchema.list_config.columns[colIndex] = { ...updatedSchema.list_config.columns[colIndex], ...updates };
      setCurrentSchema(updatedSchema);
    }
  };

  const handleSave = async () => {
    if (!selectedTable || !currentSchema) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('ui_schemas')
        .update({
          form_config: currentSchema.form_config,
          list_config: currentSchema.list_config
        })
        .eq('table_name', selectedTable);

      if (error) throw error;
      alert('تم حفظ التعديلات بنجاح!');
      fetchSchemas();
    } catch (err: any) {
      alert('خطأ في الحفظ: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Preview Component
  const FormPreview = () => (
    <div className="p-8 bg-slate-900 rounded-xl border border-slate-800 max-w-2xl mx-auto mt-4">
      <h3 className="text-xl font-bold text-white mb-6 pb-4 border-b border-slate-800">
        {currentSchema?.form_config?.title || 'معاينة النموذج'}
      </h3>
      <div className="space-y-4">
        {currentSchema?.form_config?.fields.map((field: any) => (
          <div key={field.key}>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              {field.label} {field.required && <span className="text-red-500">*</span>}
            </label>
            {field.type === 'textarea' ? (
              <textarea className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:ring-2 focus:ring-blue-500 outline-none h-24" disabled />
            ) : field.type === 'select' ? (
              <select className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:ring-2 focus:ring-blue-500 outline-none" disabled>
                <option>اختر...</option>
                {field.options?.map((opt: string) => <option key={opt}>{opt}</option>)}
              </select>
            ) : (
              <input type={field.type} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:ring-2 focus:ring-blue-500 outline-none" disabled />
            )}
          </div>
        ))}
        <button className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl mt-4 opacity-50 cursor-not-allowed">
          حفظ البيانات (معاينة)
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 h-[calc(100vh-100px)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-500" />
            محرر النظام الذكي
          </h1>
          <p className="text-slate-400 text-sm mt-1">تخصيص واجهات النظام وحقول الإدخال بسهولة</p>
        </div>
        <button 
          onClick={handleSave} 
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-blue-900/20 w-full sm:w-auto justify-center"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          حفظ التغييرات
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 overflow-hidden">
        {/* Sidebar List (Tables) */}
        <div className="lg:col-span-3 bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col shadow-xl h-64 lg:h-auto">
          <div className="p-4 bg-slate-950 border-b border-slate-800 font-bold text-slate-300 flex justify-between items-center">
            <span>الجداول</span>
            <button onClick={fetchSchemas} className="p-1 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-y-auto flex-1 p-2 space-y-1 custom-scrollbar">
            {loading ? (
              <div className="p-4 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-500" /></div>
            ) : (
              schemas.map((schema) => (
                <button
                  key={schema.id}
                  onClick={() => selectSchema(schema)}
                  className={`w-full text-right px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center justify-between group ${
                    selectedTable === schema.table_name 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <div className="truncate">
                    <span className="block font-bold">{schema.form_config.title || schema.table_name}</span>
                    <span className="block text-[10px] opacity-60 font-mono mt-0.5 truncate">{schema.table_name}</span>
                  </div>
                  {selectedTable === schema.table_name && <Check className="w-4 h-4 opacity-80" />}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Editor Area */}
        <div className="lg:col-span-9 bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col shadow-2xl">
          {currentSchema ? (
            <>
              {/* Tabs */}
              <div className="flex border-b border-slate-800 bg-slate-950">
                <button
                  onClick={() => setActiveTab('editor')}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'editor' ? 'text-blue-500 border-b-2 border-blue-500 bg-slate-900' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Code className="w-4 h-4" />
                  محرر الحقول
                </button>
                <button
                  onClick={() => setActiveTab('list')}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'list' ? 'text-blue-500 border-b-2 border-blue-500 bg-slate-900' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <LayoutTemplate className="w-4 h-4" />
                  محرر الجداول
                </button>
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'preview' ? 'text-blue-500 border-b-2 border-blue-500 bg-slate-900' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  معاينة النموذج
                </button>
              </div>

              {activeTab === 'preview' ? (
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-slate-950/50">
                  <FormPreview />
                </div>
              ) : activeTab === 'list' ? (
                <>
                  <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-4">
                    {(currentSchema.list_config?.columns || []).map((col: any, index: number) => (
                      <div 
                        key={col.key} 
                        className={`p-4 rounded-xl border transition-all group ${
                          editingField === col.key 
                            ? 'bg-slate-800 border-blue-500/50 ring-1 ring-blue-500/20' 
                            : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {editingField === col.key ? (
                              <>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 block">اسم العمود (Label)</label>
                                  <input 
                                    type="text" 
                                    value={col.label} 
                                    onChange={(e) => handleUpdateColumn(col.key, { label: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 block">النوع (Type)</label>
                                  <select 
                                    value={col.type} 
                                    onChange={(e) => handleUpdateColumn(col.key, { type: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                  >
                                    <option value="text">نص (Text)</option>
                                    <option value="number">رقم (Number)</option>
                                    <option value="date">تاريخ (Date)</option>
                                    <option value="boolean">نعم/لا (Boolean)</option>
                                    <option value="badge">شارة (Badge)</option>
                                  </select>
                                </div>
                                {col.type === 'badge' && (
                                  <div>
                                    <label className="text-xs text-slate-500 mb-1 block">شكل الشارة (Variant)</label>
                                    <select 
                                      value={col.variant || 'default'} 
                                      onChange={(e) => handleUpdateColumn(col.key, { variant: e.target.value })}
                                      className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                    >
                                      <option value="default">افتراضي</option>
                                      <option value="status">حالة (Status)</option>
                                      <option value="priority">أولوية (Priority)</option>
                                    </select>
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center text-slate-500 font-mono text-xs border border-slate-800">
                                  {index + 1}
                                </div>
                                <div>
                                  <h3 className="font-bold text-white text-base">{col.label}</h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs font-mono text-blue-400 bg-blue-900/20 px-1.5 py-0.5 rounded border border-blue-900/30">{col.key}</span>
                                    <span className="text-xs text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">{col.type}</span>
                                    {col.variant && <span className="text-xs text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">{col.variant}</span>}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {editingField === col.key ? (
                              <button 
                                onClick={() => setEditingField(null)}
                                className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                                title="إنهاء التعديل"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            ) : (
                              <button 
                                onClick={() => setEditingField(col.key)}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                title="تعديل"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}
                            <button 
                              onClick={() => handleRemoveColumn(col.key)}
                              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                              title="حذف"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add New Column Form */}
                  <div className="p-6 bg-slate-950 border-t border-slate-800">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Plus className="w-4 h-4 text-blue-500" />
                        إضافة عمود جديد
                      </h3>
                      <button 
                        onClick={() => handlePredictAI(newColumn.label, true)}
                        disabled={isPredicting || !newColumn.label}
                        className="text-xs bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 border border-indigo-500/30"
                      >
                        {isPredicting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        توقع المفتاح والنوع بالذكاء الاصطناعي
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">اسم العمود (Label)</label>
                        <input 
                          type="text" 
                          placeholder="مثال: الحالة"
                          value={newColumn.label}
                          onChange={(e) => setNewColumn({ ...newColumn, label: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none placeholder:text-slate-600"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">مفتاح العمود (Key)</label>
                        <input 
                          type="text" 
                          placeholder="e.g., status"
                          value={newColumn.key}
                          onChange={(e) => setNewColumn({ ...newColumn, key: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none placeholder:text-slate-600 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">النوع</label>
                        <select 
                          value={newColumn.type}
                          onChange={(e) => setNewColumn({ ...newColumn, type: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none"
                        >
                          <option value="text">نص (Text)</option>
                          <option value="number">رقم (Number)</option>
                          <option value="date">تاريخ (Date)</option>
                          <option value="boolean">نعم/لا (Boolean)</option>
                          <option value="badge">شارة (Badge)</option>
                        </select>
                      </div>
                      <button 
                        onClick={handleAddColumn}
                        className="bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-bold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-700 hover:border-blue-500"
                      >
                        <Plus className="w-5 h-5" />
                        <span>إضافة</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Fields List */}
                  <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-4">
                    {currentSchema.form_config.fields.map((field: any, index: number) => (
                      <div 
                        key={field.key} 
                        className={`p-4 rounded-xl border transition-all group ${
                          editingField === field.key 
                            ? 'bg-slate-800 border-blue-500/50 ring-1 ring-blue-500/20' 
                            : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {editingField === field.key ? (
                              <>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 block">اسم الحقل (Label)</label>
                                  <input 
                                    type="text" 
                                    value={field.label} 
                                    onChange={(e) => handleUpdateField(field.key, { label: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 block">النوع (Type)</label>
                                  <select 
                                    value={field.type} 
                                    onChange={(e) => handleUpdateField(field.key, { type: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                  >
                                    <option value="text">نص (Text)</option>
                                    <option value="number">رقم (Number)</option>
                                    <option value="textarea">نص طويل (Textarea)</option>
                                    <option value="date">تاريخ (Date)</option>
                                    <option value="select">قائمة (Select)</option>
                                    <option value="boolean">نعم/لا (Boolean)</option>
                                  </select>
                                </div>
                                {field.type === 'select' && (
                                  <div className="md:col-span-2">
                                    <label className="text-xs text-slate-500 mb-1 block">الخيارات (مفصولة بفاصلة)</label>
                                    <input 
                                      type="text" 
                                      placeholder="مثال: خيار 1, خيار 2, خيار 3"
                                      value={field.options?.join(', ') || ''}
                                      onChange={(e) => handleUpdateField(field.key, { options: e.target.value.split(',').map(s => s.trim()) })}
                                      className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                    />
                                  </div>
                                )}
                                <div className="flex items-center gap-2 mt-2">
                                  <input 
                                    type="checkbox" 
                                    checked={field.required} 
                                    onChange={(e) => handleUpdateField(field.key, { required: e.target.checked })}
                                    className="rounded bg-slate-900 border-slate-700 text-blue-500 focus:ring-blue-500"
                                  />
                                  <span className="text-sm text-slate-400">مطلوب (Required)</span>
                                </div>
                              </>
                            ) : (
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center text-slate-500 font-mono text-xs border border-slate-800">
                                  {index + 1}
                                </div>
                                <div>
                                  <h3 className="font-bold text-white text-base">{field.label}</h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs font-mono text-blue-400 bg-blue-900/20 px-1.5 py-0.5 rounded border border-blue-900/30">{field.key}</span>
                                    <span className="text-xs text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">{field.type}</span>
                                    {field.required && <span className="text-[10px] text-red-400 bg-red-900/20 px-1.5 py-0.5 rounded border border-red-900/30">مطلوب</span>}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {editingField === field.key ? (
                              <button 
                                onClick={() => setEditingField(null)}
                                className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                                title="إنهاء التعديل"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            ) : (
                              <button 
                                onClick={() => setEditingField(field.key)}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                title="تعديل"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}
                            <button 
                              onClick={() => handleRemoveField(field.key)}
                              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                              title="حذف"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add New Field Form */}
                  <div className="p-6 bg-slate-950 border-t border-slate-800">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                      <Plus className="w-4 h-4 text-blue-500" />
                      إضافة حقل جديد
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">مفتاح الحقل (Key)</label>
                        <input 
                          type="text" 
                          placeholder="e.g., phone_number"
                          value={newField.key}
                          onChange={(e) => setNewField({ ...newField, key: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none placeholder:text-slate-600 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">اسم الحقل (Label)</label>
                        <input 
                          type="text" 
                          placeholder="مثال: رقم الهاتف"
                          value={newField.label}
                          onChange={(e) => setNewField({ ...newField, label: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none placeholder:text-slate-600"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">النوع</label>
                        <select 
                          value={newField.type}
                          onChange={(e) => setNewField({ ...newField, type: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none"
                        >
                          <option value="text">نص (Text)</option>
                          <option value="number">رقم (Number)</option>
                          <option value="textarea">نص طويل (Textarea)</option>
                          <option value="date">تاريخ (Date)</option>
                          <option value="select">قائمة (Select)</option>
                          <option value="boolean">نعم/لا (Boolean)</option>
                        </select>
                      </div>
                      <button 
                        onClick={handleAddField}
                        className="bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-bold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-700 hover:border-blue-500"
                      >
                        <Plus className="w-5 h-5" />
                        <span>إضافة</span>
                      </button>
                    </div>
                    {newField.type === 'select' && (
                      <div className="mt-4">
                        <label className="text-xs text-slate-500 mb-1 block">الخيارات (مفصولة بفاصلة)</label>
                        <input 
                          type="text" 
                          placeholder="مثال: خيار 1, خيار 2, خيار 3"
                          value={optionsInput}
                          onChange={(e) => setOptionsInput(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-12">
              <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6 animate-pulse">
                <Settings className="w-10 h-10 opacity-50" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">اختر جدولاً للتعديل</h3>
              <p className="text-sm max-w-xs text-center opacity-70">قم باختيار أحد الجداول من القائمة الجانبية للبدء في تخصيص الحقول والواجهات.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
