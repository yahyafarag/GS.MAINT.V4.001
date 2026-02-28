import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSovereign } from '@/src/shared/hooks/useSovereign';
import { useAuth } from '@/src/modules/auth/context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { ColumnConfig, FormConfig } from '@/src/shared/types';
import { Loader2, Plus, AlertCircle, RefreshCw, Trash2, Edit2, Eye, Search, Download, Upload, Filter, X, Star, ChevronLeft, ChevronRight, CheckSquare, Square, UserPlus, Check } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import SovereignActionModal from './SovereignActionModal';
import * as XLSX from 'xlsx';
import { supabase } from '@/src/shared/lib/supabase';
import { toast } from 'sonner';

interface AllowedActions {
  create?: string[];
  update?: string[];
  delete?: string[];
}

interface SovereignTableProps {
  tableName: string;
  title?: string;
  onView?: (record: any) => void;
  sortColumn?: string;
  ascending?: boolean;
  readOnly?: boolean;
  selectQuery?: string;
  customColumns?: ColumnConfig[];
  customFormConfig?: FormConfig;
  allowedActions?: AllowedActions;
  enableRealtime?: boolean;
}

const getNestedValue = (obj: any, path: string) => {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
};

export default function SovereignTable({ 
  tableName, 
  title, 
  onView, 
  sortColumn, 
  ascending, 
  readOnly = false, 
  selectQuery = '*', 
  customColumns, 
  customFormConfig,
  allowedActions,
  enableRealtime = false
}: SovereignTableProps) {
  const { user, profile } = useAuth();
  
  // Pagination & Filter State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [bulkUpdateField, setBulkUpdateField] = useState<string | null>(null);
  const [bulkUpdateValue, setBulkUpdateValue] = useState<any>(null);
  const [technicians, setTechnicians] = useState<any[]>([]);

  const { data, schema, loading, error, totalCount, fetchData, fetchAllData, insertRecord, updateRecord, deleteRecord, bulkDelete, bulkUpdate } = useSovereign({ 
    tableName, 
    sortColumn, 
    ascending,
    selectQuery,
    page: currentPage,
    pageSize,
    filters,
    searchTerm: debouncedSearchTerm,
    enableRealtime
  });

  useEffect(() => {
    setSelectedIds(new Set());
  }, [data]);

  useEffect(() => {
    if (schema?.form_config?.fields?.some((f: any) => f.key === 'assigned_to')) {
      fetchTechnicians();
    }
  }, [schema]);

  const fetchTechnicians = async () => {
    const { data: techs } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'technician');
    if (techs) setTechnicians(techs);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === data.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.map(item => item.id)));
    }
  };

  const toggleSelectRow = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    toast(`هل أنت متأكد من حذف ${selectedIds.size} سجل؟`, {
      action: {
        label: 'حذف الكل',
        onClick: async () => {
          const ids = Array.from(selectedIds);
          const result = await bulkDelete(ids);
          if (result.success) {
            toast.success(`تم حذف ${ids.length} سجل بنجاح`);
            setSelectedIds(new Set());
          } else {
            toast.error('حدث خطأ أثناء الحذف الجماعي');
          }
        }
      },
      cancel: { label: 'إلغاء', onClick: () => {} }
    });
  };

  const handleBulkAssign = async (techId: string) => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    const result = await bulkUpdate(ids, { assigned_to: techId });
    if (result.success) {
      toast.success(`تم إسناد ${ids.length} بلاغ بنجاح`);
      setSelectedIds(new Set());
      setIsBulkUpdating(false);
    } else {
      toast.error('حدث خطأ أثناء الإسناد الجماعي');
    }
  };

  const canPerformAction = (action: 'create' | 'update' | 'delete') => {
    if (readOnly) return false;
    if (!allowedActions) return true; // Default to allowed if no restrictions defined
    if (!profile?.role) return false; // No role = no access if restrictions exist
    
    const allowedRoles = allowedActions[action];
    if (!allowedRoles) return true; // If specific action not restricted, allow it
    
    return allowedRoles.includes(profile.role);
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const baseColumns: ColumnConfig[] = useMemo(() => {
    if (customColumns) return customColumns;
    // Defensive check for schema structure
    if (schema && schema.list_config && Array.isArray(schema.list_config.columns)) {
      return schema.list_config.columns;
    }
    return [];
  }, [customColumns, schema]);

  const columns = useMemo(() => {
    if (!data || data.length === 0 || baseColumns.length > 0) return baseColumns;
    
    const dataKeys = Object.keys(data[0]);
    const existingKeys = new Set(baseColumns.map(c => c.key));
    
    const missingColumns: ColumnConfig[] = dataKeys
      .filter(key => !existingKeys.has(key) && typeof data[0][key] !== 'object')
      .map(key => ({
        key,
        label: key, // Use the key as the label for missing columns
        type: key.includes('date') || key.includes('_at') ? 'date' : typeof data[0][key] === 'boolean' ? 'boolean' : 'text'
      }));
      
    return [...baseColumns, ...missingColumns];
  }, [baseColumns, data]);

  // Client-side filtering is removed in favor of Server-side filtering via useSovereign
  const filteredData = data; 

  const getFilterOptions = (col: ColumnConfig) => {
    const formField = schema?.form_config?.fields?.find((f: any) => f.key === col.key);
    if (formField?.options) {
      return (formField.options || []).map((opt: string) => ({ label: opt, value: opt }));
    }
    const values = (data || []).map(item => getNestedValue(item, col.key)).filter(v => v !== null && v !== undefined && v !== '');
    return Array.from(new Set(values)).map(val => ({ label: String(val), value: String(val) }));
  };

  const handleExport = async () => {
    if (totalCount === 0) {
      toast.warning('لا توجد بيانات لتصديرها');
      return;
    }
    
    toast.loading('جاري تجهيز الملف للتصدير...', { id: 'export-toast' });
    try {
      const allData = await fetchAllData();
      if (!allData || allData.length === 0) throw new Error('No data');
      
      const worksheet = XLSX.utils.json_to_sheet(allData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
      XLSX.writeFile(workbook, `${tableName}_export_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`);
      toast.success('تم تصدير البيانات بنجاح', { id: 'export-toast' });
    } catch (error) {
      toast.error('حدث خطأ أثناء التصدير', { id: 'export-toast' });
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length > 0) {
        // Remove id if it exists to let database generate it, unless it's an update
        const cleanData = jsonData.map((row: any) => {
          const { id, created_at, ...rest } = row;
          return rest;
        });

        // Use RPC for secure import
        const { data: result, error } = await supabase.rpc('bulk_import_data', {
          p_table_name: tableName,
          p_data: cleanData
        });

        if (error) throw error;
        if (!result.success) throw new Error(result.error);
        
        toast.success(`تم استيراد ${jsonData.length} سجل بنجاح!`);
        fetchData();
      } else {
        toast.warning('الملف فارغ أو لا يحتوي على بيانات صالحة');
      }
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error('حدث خطأ أثناء الاستيراد: ' + error.message);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    // Using a custom toast for confirmation instead of window.confirm
    toast('هل أنت متأكد من حذف هذا السجل؟', {
      action: {
        label: 'حذف',
        onClick: async () => {
          await deleteRecord(id);
          toast.success('تم حذف السجل بنجاح');
        }
      },
      cancel: {
        label: 'إلغاء',
        onClick: () => {}
      }
    });
  };

  const handleEdit = (record: any) => {
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  const handleSave = async (formData: any) => {
    if (editingRecord) {
      await updateRecord(editingRecord.id, formData);
    } else {
      await insertRecord(formData);
    }
    setIsModalOpen(false);
    setEditingRecord(null);
  };

  const renderCell = (item: any, col: ColumnConfig) => {
    const value = getNestedValue(item, col.key);
    if (value === null || value === undefined) return <span className="text-slate-600">-</span>;

    if (col.type === 'date') {
      return format(new Date(value), 'dd MMM yyyy', { locale: ar });
    }
    if (col.type === 'boolean') {
      return value ? (
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <Check className="w-3 h-3 mr-1" />
          نعم
        </span>
      ) : (
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700">
          <X className="w-3 h-3 mr-1" />
          لا
        </span>
      );
    }
    if (col.type === 'stars') {
      const rating = parseInt(value) || 0;
      return (
        <div className="flex gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-4 h-4 ${i < rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'}`} />
          ))}
        </div>
      );
    }
    if (col.type === 'currency') {
      return (
        <span className="font-mono text-emerald-400 font-bold">
          {Number(value).toLocaleString('en-US', { style: 'currency', currency: 'EGP' }).replace('EGP', 'ج.م')}
        </span>
      );
    }
    if (col.type === 'badge') {
      let colorClass = 'bg-slate-800 text-slate-300 border-slate-700';
      if (col.variant === 'status') {
        if (value === 'open') colorClass = 'bg-red-500/10 text-red-400 border-red-500/20';
        if (value === 'in_progress') colorClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
        if (value === 'resolved' || value === 'active') colorClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
        if (value === 'closed') colorClass = 'bg-slate-800 text-slate-400 border-slate-700';
        // Roles
        if (value === 'admin') colorClass = 'bg-purple-500/10 text-purple-400 border-purple-500/20';
        if (value === 'manager') colorClass = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
        if (value === 'technician') colorClass = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      }
      if (col.variant === 'priority') {
        if (value === 'critical') colorClass = 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.2)]';
        if (value === 'high') colorClass = 'bg-orange-500/10 text-orange-400 border-orange-500/20';
        if (value === 'medium') colorClass = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
        if (value === 'low') colorClass = 'bg-slate-800 text-slate-400 border-slate-700';
      }
      return (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border ${colorClass}`}>
          {value === 'critical' && <AlertCircle className="w-3 h-3 mr-1" />}
          {value}
        </span>
      );
    }
    return <span className="text-slate-300 font-medium">{String(value)}</span>;
  };

  if (error) {
    return (
      <div className="p-6 bg-red-900/20 border border-red-900/50 rounded-xl text-red-400 flex items-center gap-3">
        <AlertCircle className="w-6 h-6" />
        <div>
          <h3 className="font-bold">حدث خطأ في تحميل البيانات</h3>
          <p className="text-sm opacity-80">{error}</p>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="bg-slate-900 rounded-2xl shadow-xl border border-slate-800 overflow-hidden flex flex-col h-full animate-in fade-in duration-500">
      {/* Bulk Actions Toolbar */}
      {selectedIds.size > 0 && (
        <div className="bg-blue-600 px-6 py-3 flex items-center justify-between animate-in slide-in-from-top duration-300 sticky top-0 z-20 shadow-lg">
          <div className="flex items-center gap-4">
            <span className="text-white font-bold text-sm">
              تم تحديد {selectedIds.size} سجل
            </span>
            <button 
              onClick={() => setSelectedIds(new Set())}
              className="text-blue-100 hover:text-white text-xs font-medium underline"
            >
              إلغاء التحديد
            </button>
          </div>
          <div className="flex items-center gap-3">
            {schema?.form_config?.fields?.some((f: any) => f.key === 'assigned_to') && canPerformAction('update') && (
              <div className="relative group">
                <button className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all">
                  <UserPlus className="w-4 h-4" />
                  إسناد لفني
                </button>
                <div className="absolute left-0 top-full mt-1 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-2 hidden group-hover:block z-30">
                  {technicians.map(tech => (
                    <button
                      key={tech.id}
                      onClick={() => handleBulkAssign(tech.id)}
                      className="w-full text-right px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                    >
                      {tech.full_name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {canPerformAction('delete') && (
              <button 
                onClick={handleBulkDelete}
                className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                حذف المحدد
              </button>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-slate-900/50 backdrop-blur-sm">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            {title || schema?.form_config?.title || tableName}
            {loading && <Loader2 className="w-4 h-4 animate-spin text-blue-500" />}
          </h2>
          <p className="text-sm text-slate-400 mt-1">إدارة السجلات والبيانات ({totalCount} سجل)</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-5 h-5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="بحث..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-white text-sm rounded-xl pl-4 pr-10 py-2.5 focus:outline-none focus:border-blue-500 transition-colors w-full sm:w-64"
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2.5 rounded-xl transition-all border ${showFilters ? 'bg-blue-600/20 text-blue-400 border-blue-500/50' : 'text-slate-400 hover:text-white hover:bg-slate-800 border-transparent hover:border-slate-700'}`}
            title="تصفية متقدمة"
          >
            <Filter className="w-5 h-5" />
          </button>
          <button 
            onClick={fetchData} 
            className={`p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-slate-700 ${loading ? 'rotate-180' : ''}`}
            title="تحديث البيانات"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          
          {/* Import/Export Buttons */}
          <div className="flex items-center gap-1 border-r border-slate-700 pr-3 mr-1">
            <input 
              type="file" 
              accept=".xlsx, .xls, .csv" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImport}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="p-2.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-900/20 rounded-xl transition-colors border border-transparent hover:border-emerald-900/50 flex items-center gap-2 disabled:opacity-50"
              title="استيراد من Excel"
            >
              {isImporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            </button>
            <button 
              onClick={handleExport}
              className="p-2.5 text-slate-400 hover:text-blue-400 hover:bg-blue-900/20 rounded-xl transition-colors border border-transparent hover:border-blue-900/50 flex items-center gap-2"
              title="تصدير إلى Excel"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>

          {!readOnly && canPerformAction('create') && (
            <button 
              onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-blue-900/20"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">إضافة جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="p-4 border-b border-slate-800 bg-slate-900/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-in slide-in-from-top-2 duration-200">
          {columns.filter(c => c.type === 'badge' || c.type === 'boolean' || c.type === 'date' || c.type === 'text' || c.type === 'stars').map(col => (
            <div key={col.key} className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">{col.label}</label>
              {col.type === 'date' ? (
                <div className="flex items-center gap-2">
                  <input 
                    type="date" 
                    className="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                    value={filters[col.key]?.start || ''}
                    onChange={e => setFilters(prev => ({ ...prev, [col.key]: { ...prev[col.key], start: e.target.value } }))}
                  />
                  <span className="text-slate-500">-</span>
                  <input 
                    type="date" 
                    className="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                    value={filters[col.key]?.end || ''}
                    onChange={e => setFilters(prev => ({ ...prev, [col.key]: { ...prev[col.key], end: e.target.value } }))}
                  />
                </div>
              ) : col.type === 'text' && !schema?.form_config?.fields?.find((f: any) => f.key === col.key)?.options ? (
                <input 
                  type="text"
                  placeholder={`تصفية حسب ${col.label}...`}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  value={filters[col.key]?.like || ''}
                  onChange={e => setFilters(prev => ({ ...prev, [col.key]: e.target.value ? { like: e.target.value } : undefined }))}
                />
              ) : (
                <select
                  className="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  value={filters[col.key] || ''}
                  onChange={e => setFilters(prev => ({ ...prev, [col.key]: e.target.value }))}
                >
                  <option value="">الكل</option>
                  {getFilterOptions(col).map((opt: any) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              )}
            </div>
          ))}
          <div className="flex items-end">
            <button 
              onClick={() => setFilters({})}
              className="px-4 py-2 text-sm font-bold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors w-full flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" />
              مسح الفلاتر
            </button>
          </div>
        </div>
      )}

      {/* Table Area */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-right">
          <thead className="bg-slate-950 text-slate-400 text-xs uppercase font-bold tracking-wider sticky top-0 z-10">
            <tr>
              <th className="px-6 py-4 border-b border-slate-800 w-10">
                <button 
                  onClick={toggleSelectAll}
                  className="text-slate-500 hover:text-blue-400 transition-colors"
                >
                  {selectedIds.size === data.length && data.length > 0 ? (
                    <CheckSquare className="w-5 h-5 text-blue-500" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </button>
              </th>
              {columns.map((col) => (
                <th key={col.key} className="px-6 py-4 border-b border-slate-800 whitespace-nowrap">
                  {col.label}
                </th>
              ))}
              <th className="px-6 py-4 border-b border-slate-800 text-left w-24">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {loading && data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2} className="px-6 py-24 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full border-4 border-slate-800 border-t-blue-500 animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      </div>
                    </div>
                    <p className="text-sm font-medium animate-pulse">جاري تحميل البيانات...</p>
                  </div>
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2} className="px-6 py-24 text-center text-slate-500">
                  <div className="bg-slate-800/50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-700/50 shadow-inner">
                    <Search className="w-10 h-10 opacity-30" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">لا توجد نتائج</h3>
                  <p className="text-slate-400 max-w-xs mx-auto leading-relaxed mb-6">
                    {searchTerm ? 'لم يتم العثور على أي سجلات تطابق بحثك. حاول استخدام كلمات مفتاحية مختلفة.' : 'لم يتم إضافة أي بيانات في هذا الجدول بعد.'}
                  </p>
                  {searchTerm && (
                    <button 
                      onClick={() => setSearchTerm('')}
                      className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                      مسح البحث وإظهار الكل
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filteredData.map((item) => (
                <tr 
                  key={item.id} 
                  className={`hover:bg-slate-800/80 transition-all group cursor-default border-b border-slate-800/50 last:border-0 ${selectedIds.has(item.id) ? 'bg-blue-900/10' : ''}`}
                >
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => toggleSelectRow(item.id)}
                      className="text-slate-600 hover:text-blue-400 transition-colors"
                    >
                      {selectedIds.has(item.id) ? (
                        <CheckSquare className="w-5 h-5 text-blue-500" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </td>
                  {columns.map((col) => (
                    <td key={`${item.id}-${col.key}`} className="px-6 py-4 text-slate-300 text-sm whitespace-nowrap group-hover:text-white transition-colors">
                      {renderCell(item, col)}
                    </td>
                  ))}
                  <td className="px-6 py-4 text-left flex items-center gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                    {onView && (
                      <button 
                        onClick={() => onView(item)}
                        className="text-slate-400 hover:text-blue-400 font-medium text-sm transition-colors p-1.5 rounded-lg hover:bg-blue-900/20"
                        title="عرض التفاصيل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                    {!readOnly && (
                      <>
                        {canPerformAction('update') && (
                          <button 
                            onClick={() => handleEdit(item)}
                            className="text-slate-400 hover:text-blue-400 font-medium text-sm transition-colors p-1.5 rounded-lg hover:bg-blue-900/20"
                            title="تعديل"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {canPerformAction('delete') && (
                          <button 
                            onClick={() => handleDelete(item.id)}
                            className="text-slate-400 hover:text-red-400 font-medium text-sm transition-colors p-1.5 rounded-lg hover:bg-red-900/20"
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/50 backdrop-blur-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-sm text-slate-400 font-medium">
          عرض {Math.min((currentPage - 1) * pageSize + 1, totalCount)} - {Math.min(currentPage * pageSize, totalCount)} من أصل {totalCount} سجل
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1 || loading}
            className="p-2 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              // Logic to show pages around current page
              let p = i + 1;
              if (totalPages > 5) {
                if (currentPage > 3) p = currentPage - 2 + i;
                if (p > totalPages) p = totalPages - 4 + i;
              }
              
              return (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === p 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || loading}
            className="p-2 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="mr-2 bg-slate-950 border border-slate-800 text-slate-300 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="10">10 / صفحة</option>
            <option value="25">25 / صفحة</option>
            <option value="50">50 / صفحة</option>
            <option value="100">100 / صفحة</option>
          </select>
        </div>
      </div>

      {(isModalOpen && (schema || customFormConfig)) && (
        <SovereignActionModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          tableName={tableName}
          formConfig={customFormConfig || schema!.form_config}
          initialData={editingRecord}
          insertRecord={insertRecord}
          updateRecord={updateRecord}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingRecord(null);
            fetchData();
          }}
        />
      )}
    </div>
  );
}
