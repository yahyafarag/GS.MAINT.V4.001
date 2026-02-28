import React, { useState, useEffect } from 'react';
import { supabase } from '@/src/shared/lib/supabase';
import { Loader2, Save, Plus, Trash2, RefreshCw, Code, Edit2, Check, X, Eye, Settings, LayoutTemplate, ArrowUp, ArrowDown, Copy, HelpCircle, Search } from 'lucide-react';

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
  const [availableColumns, setAvailableColumns] = useState<string[]>([]);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  // Smart Translations Dictionary
  const COLUMN_TRANSLATIONS: Record<string, string> = {
    id: 'المعرف',
    created_at: 'تاريخ الإنشاء',
    updated_at: 'تاريخ التحديث',
    name: 'الاسم',
    title: 'العنوان',
    description: 'الوصف',
    status: 'الحالة',
    priority: 'الأولوية',
    type: 'النوع',
    user_id: 'المستخدم',
    assigned_to: 'مسند إلى',
    branch_id: 'الفرع',
    notes: 'ملاحظات',
    phone: 'رقم الهاتف',
    email: 'البريد الإلكتروني',
    address: 'العنوان',
    quantity: 'الكمية',
    price: 'السعر',
    total: 'الإجمالي',
    date: 'التاريخ',
    image: 'الصورة',
    avatar: 'الصورة الشخصية',
    role: 'الدور',
    active: 'نشط',
    location: 'الموقع',
    ticket_number: 'رقم البلاغ',
    serial_number: 'الرقم التسلسلي',
    model: 'الموديل',
    warranty_expiry: 'تاريخ انتهاء الضمان',
    purchase_date: 'تاريخ الشراء'
  };

  useEffect(() => {
    fetchSchemas();
  }, []);

  useEffect(() => {
    if (selectedTable) {
      fetchTableStructure(selectedTable);
    }
  }, [selectedTable]);

  const fetchTableStructure = async (tableName: string) => {
    // Fetch a single record to inspect keys
    const { data, error } = await supabase.from(tableName).select('*').limit(1);
    if (!error && data && data.length > 0) {
      const keys = Object.keys(data[0]);
      setAvailableColumns(keys);
    } else {
      // Fallback or empty table
      setAvailableColumns([]);
    }
  };

  const handleColumnSelect = (colKey: string, target: 'field' | 'column') => {
    const suggestedLabel = COLUMN_TRANSLATIONS[colKey] || colKey.replace(/_/g, ' ');
    
    // Simple Type Inference
    let suggestedType = 'text';
    if (colKey.includes('date') || colKey.includes('_at')) suggestedType = 'date';
    else if (colKey.includes('is_') || colKey.includes('has_')) suggestedType = 'boolean';
    else if (colKey.includes('description') || colKey.includes('notes')) suggestedType = 'textarea';
    else if (['status', 'priority', 'type', 'role'].includes(colKey)) suggestedType = 'select'; // Or badge for columns
    else if (colKey.includes('id') && colKey !== 'id') suggestedType = 'text'; // Foreign keys usually text/uuid
    else if (colKey === 'quantity' || colKey === 'price' || colKey === 'total') suggestedType = 'number';

    if (target === 'field') {
      setNewField({
        ...newField,
        key: colKey,
        label: suggestedLabel,
        type: suggestedType
      });
    } else {
      setNewColumn({
        ...newColumn,
        key: colKey,
        label: suggestedLabel,
        type: suggestedType === 'select' ? 'badge' : suggestedType, // Columns use badges for status
        variant: ['status', 'priority'].includes(colKey) ? (colKey as any) : 'default'
      });
    }
  };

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

  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredFields = currentSchema?.form_config?.fields?.filter((field: any) => 
    field.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
    field.key.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const filteredColumns = currentSchema?.list_config?.columns?.filter((col: any) => 
    col.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
    col.key.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const toggleFieldSelection = (key: string) => {
    if (selectedFields.includes(key)) {
      setSelectedFields(selectedFields.filter(k => k !== key));
    } else {
      setSelectedFields([...selectedFields, key]);
    }
  };

  const toggleColumnSelection = (key: string) => {
    if (selectedColumns.includes(key)) {
      setSelectedColumns(selectedColumns.filter(k => k !== key));
    } else {
      setSelectedColumns([...selectedColumns, key]);
    }
  };

  const handleBulkDeleteFields = () => {
    if (!window.confirm(`هل أنت متأكد من حذف ${selectedFields.length} حقول؟`)) return;
    
    const updatedSchema = { ...currentSchema };
    updatedSchema.form_config.fields = updatedSchema.form_config.fields.filter(
      (f: any) => !selectedFields.includes(f.key)
    );
    setCurrentSchema(updatedSchema);
    setSelectedFields([]);
  };

  const handleBulkDeleteColumns = () => {
    if (!window.confirm(`هل أنت متأكد من حذف ${selectedColumns.length} أعمدة؟`)) return;

    const updatedSchema = { ...currentSchema };
    updatedSchema.list_config.columns = updatedSchema.list_config.columns.filter(
      (c: any) => !selectedColumns.includes(c.key)
    );
    setCurrentSchema(updatedSchema);
    setSelectedColumns([]);
  };

  const moveField = (index: number, direction: 'up' | 'down') => {
    const updatedSchema = { ...currentSchema };
    const fields = [...updatedSchema.form_config.fields];
    
    if (direction === 'up' && index > 0) {
      [fields[index], fields[index - 1]] = [fields[index - 1], fields[index]];
    } else if (direction === 'down' && index < fields.length - 1) {
      [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]];
    }
    
    updatedSchema.form_config.fields = fields;
    setCurrentSchema(updatedSchema);
  };

  const moveColumn = (index: number, direction: 'up' | 'down') => {
    const updatedSchema = { ...currentSchema };
    const columns = [...updatedSchema.list_config.columns];
    
    if (direction === 'up' && index > 0) {
      [columns[index], columns[index - 1]] = [columns[index - 1], columns[index]];
    } else if (direction === 'down' && index < columns.length - 1) {
      [columns[index], columns[index + 1]] = [columns[index + 1], columns[index]];
    }
    
    updatedSchema.list_config.columns = columns;
    setCurrentSchema(updatedSchema);
  };

  const duplicateField = (field: any) => {
    const newField = { ...field, key: `${field.key}_copy`, label: `${field.label} (نسخة)` };
    const updatedSchema = { ...currentSchema };
    updatedSchema.form_config.fields.push(newField);
    setCurrentSchema(updatedSchema);
  };

  const duplicateColumn = (col: any) => {
    const newCol = { ...col, key: `${col.key}_copy`, label: `${col.label} (نسخة)` };
    const updatedSchema = { ...currentSchema };
    updatedSchema.list_config.columns.push(newCol);
    setCurrentSchema(updatedSchema);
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
  const FormPreview = () => {
    if (!currentSchema) return null;
    
    return (
      <div className="max-w-2xl mx-auto bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-2xl relative mt-4">
        <div className="absolute top-4 left-4">
          <button 
            onClick={() => setCurrentSchema({...currentSchema})} 
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            title="تحديث المعاينة"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-2">{currentSchema.form_config.title}</h2>
          <p className="text-slate-400">هذا نموذج لمعاينة الشكل النهائي للنموذج</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {currentSchema.form_config.fields.map((field: any) => (
            <div key={field.key} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              
              {field.type === 'textarea' ? (
                <textarea 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all min-h-[100px]"
                  placeholder={`أدخل ${field.label}...`}
                />
              ) : field.type === 'select' ? (
                <select className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all appearance-none">
                  <option value="">اختر {field.label}...</option>
                  {field.options?.map((opt: string) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : field.type === 'boolean' ? (
                <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3">
                  <div className="w-10 h-5 bg-slate-800 rounded-full relative cursor-pointer">
                    <div className="w-3 h-3 bg-slate-400 rounded-full absolute top-1 left-1 transition-all"></div>
                  </div>
                  <span className="text-sm text-slate-400">تفعيل {field.label}</span>
                </div>
              ) : (
                <input 
                  type={field.type} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                  placeholder={`أدخل ${field.label}...`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 flex justify-end gap-3">
          <button className="px-6 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors font-medium">
            إلغاء
          </button>
          <button className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-900/20 transition-all">
            حفظ البيانات
          </button>
        </div>
      </div>
    );
  };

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
                  onClick={() => { setActiveTab('editor'); setSearchTerm(''); }}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'editor' ? 'text-blue-500 border-b-2 border-blue-500 bg-slate-900' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Code className="w-4 h-4" />
                  محرر الحقول
                </button>
                <button
                  onClick={() => { setActiveTab('list'); setSearchTerm(''); }}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'list' ? 'text-blue-500 border-b-2 border-blue-500 bg-slate-900' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <LayoutTemplate className="w-4 h-4" />
                  محرر الجداول
                </button>
                <button
                  onClick={() => { setActiveTab('preview'); setSearchTerm(''); }}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'preview' ? 'text-blue-500 border-b-2 border-blue-500 bg-slate-900' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  معاينة النموذج
                </button>
              </div>

              {/* Search Bar */}
              {activeTab !== 'preview' && (
                <div className="p-4 bg-slate-900 border-b border-slate-800">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="بحث عن حقل أو عمود..." 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-sm text-white focus:border-blue-500 outline-none transition-all"
                    />
                    {searchTerm && (
                      <button 
                        onClick={() => setSearchTerm('')}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'preview' ? (
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-slate-950/50">
                  <FormPreview />
                </div>
              ) : activeTab === 'list' ? (
                <>
                  <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-4">
                    {/* Bulk Actions Bar */}
                    {selectedColumns.length > 0 && (
                      <div className="sticky top-0 z-10 bg-slate-800 border border-slate-700 rounded-xl p-3 flex items-center justify-between shadow-lg mb-4 animate-in slide-in-from-top-2">
                        <span className="text-white font-bold text-sm mr-2">تم تحديد {selectedColumns.length} عناصر</span>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setSelectedColumns([])}
                            className="px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                          >
                            إلغاء التحديد
                          </button>
                          <button 
                            onClick={handleBulkDeleteColumns}
                            className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Trash2 className="w-3 h-3" />
                            حذف المحدد
                          </button>
                        </div>
                      </div>
                    )}

                    {filteredColumns.map((col: any, index: number) => (
                      <div 
                        key={col.key} 
                        className={`p-4 rounded-xl border transition-all group relative ${
                          selectedColumns.includes(col.key) ? 'bg-blue-900/10 border-blue-500/30' :
                          editingField === col.key 
                            ? 'bg-slate-800 border-blue-500/50 ring-1 ring-blue-500/20' 
                            : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {/* Selection Checkbox */}
                        <div className="absolute top-4 left-4 z-10">
                          <input 
                            type="checkbox"
                            checked={selectedColumns.includes(col.key)}
                            onChange={() => toggleColumnSelection(col.key)}
                            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </div>

                        <div className="flex items-start justify-between gap-4 pl-8">
                          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {editingField === col.key ? (
                              <>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                    اسم العمود (Label)
                                    <span title="الاسم الذي سيظهر للمستخدم في رأس الجدول" className="cursor-help">
                                      <HelpCircle className="w-3 h-3 text-slate-600" />
                                    </span>
                                  </label>
                                  <input 
                                    type="text" 
                                    value={col.label} 
                                    onChange={(e) => handleUpdateColumn(col.key, { label: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                    النوع (Type)
                                    <span title="يحدد كيفية عرض البيانات (نص، رقم، تاريخ، شارة حالة)" className="cursor-help">
                                      <HelpCircle className="w-3 h-3 text-slate-600" />
                                    </span>
                                  </label>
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
                              onClick={() => duplicateColumn(col)}
                              className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-900/20 rounded-lg transition-colors"
                              title="نسخ"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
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
                        onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
                        className="text-xs text-slate-500 hover:text-blue-400 underline"
                      >
                        {showTechnicalDetails ? 'إخفاء التفاصيل التقنية' : 'عرض التفاصيل التقنية'}
                      </button>
                    </div>
                    
                    {/* Smart Discovery Section */}
                    {availableColumns.length > 0 && (
                      <div className="mb-4">
                        <label className="text-xs text-slate-500 mb-2 block">اختر من حقول قاعدة البيانات المتاحة:</label>
                        <div className="flex flex-wrap gap-2">
                          {availableColumns
                            .filter(col => !currentSchema.list_config?.columns?.some((c: any) => c.key === col))
                            .map(col => (
                            <button
                              key={col}
                              onClick={() => handleColumnSelect(col, 'column')}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-blue-900/30 border border-slate-800 hover:border-blue-500/50 rounded-lg text-xs font-mono text-slate-300 transition-all"
                            >
                              {col}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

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
                      
                      {showTechnicalDetails && (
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
                      )}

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
                    {/* Bulk Actions Bar */}
                    {selectedFields.length > 0 && (
                      <div className="sticky top-0 z-10 bg-slate-800 border border-slate-700 rounded-xl p-3 flex items-center justify-between shadow-lg mb-4 animate-in slide-in-from-top-2">
                        <span className="text-white font-bold text-sm mr-2">تم تحديد {selectedFields.length} عناصر</span>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setSelectedFields([])}
                            className="px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                          >
                            إلغاء التحديد
                          </button>
                          <button 
                            onClick={handleBulkDeleteFields}
                            className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Trash2 className="w-3 h-3" />
                            حذف المحدد
                          </button>
                        </div>
                      </div>
                    )}

                    {filteredFields.map((field: any, index: number) => (
                      <div 
                        key={field.key} 
                        className={`p-4 rounded-xl border transition-all group relative ${
                          selectedFields.includes(field.key) ? 'bg-blue-900/10 border-blue-500/30' :
                          editingField === field.key 
                            ? 'bg-slate-800 border-blue-500/50 ring-1 ring-blue-500/20' 
                            : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {/* Selection Checkbox */}
                        <div className="absolute top-4 left-4 z-10">
                          <input 
                            type="checkbox"
                            checked={selectedFields.includes(field.key)}
                            onChange={() => toggleFieldSelection(field.key)}
                            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </div>

                        <div className="flex items-start justify-between gap-4 pl-8">
                          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {editingField === field.key ? (
                              <>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                    اسم الحقل (Label)
                                    <span title="الاسم الذي سيظهر للمستخدم فوق حقل الإدخال" className="cursor-help">
                                      <HelpCircle className="w-3 h-3 text-slate-600" />
                                    </span>
                                  </label>
                                  <input 
                                    type="text" 
                                    value={field.label} 
                                    onChange={(e) => handleUpdateField(field.key, { label: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                    النوع (Type)
                                    <span title="يحدد نوع الإدخال (نص، رقم، قائمة منسدلة، إلخ)" className="cursor-help">
                                      <HelpCircle className="w-3 h-3 text-slate-600" />
                                    </span>
                                  </label>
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
                                <div className="flex flex-col gap-1">
                                  <button 
                                    onClick={() => moveField(index, 'up')}
                                    disabled={index === 0}
                                    className="p-1 text-slate-500 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button 
                                    onClick={() => moveField(index, 'down')}
                                    disabled={index === (currentSchema.form_config?.fields?.length || 0) - 1}
                                    className="p-1 text-slate-500 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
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
                              onClick={() => duplicateField(field)}
                              className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-900/20 rounded-lg transition-colors"
                              title="نسخ"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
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

                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Plus className="w-4 h-4 text-blue-500" />
                          إضافة حقل جديد
                        </h3>
                        <button 
                          onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
                          className="text-xs text-slate-500 hover:text-blue-400 underline"
                        >
                          {showTechnicalDetails ? 'إخفاء التفاصيل التقنية' : 'عرض التفاصيل التقنية'}
                        </button>
                      </div>

                    {/* Smart Discovery Section */}
                    {availableColumns.length > 0 && (
                      <div className="mb-4">
                        <label className="text-xs text-slate-500 mb-2 block">اختر من حقول قاعدة البيانات المتاحة:</label>
                        <div className="flex flex-wrap gap-2">
                          {availableColumns
                            .filter(col => !currentSchema.form_config?.fields?.some((f: any) => f.key === col))
                            .map(col => (
                            <button
                              key={col}
                              onClick={() => handleColumnSelect(col, 'field')}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-blue-900/30 border border-slate-800 hover:border-blue-500/50 rounded-lg text-xs font-mono text-slate-300 transition-all"
                            >
                              {col}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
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
                      
                      {showTechnicalDetails && (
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
                      )}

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
