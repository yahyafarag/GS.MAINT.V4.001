import React, { useState, useMemo, useRef } from 'react';
import { useSovereign } from '../../hooks/useSovereign';
import { ColumnConfig } from '../../types';
import { Loader2, Plus, AlertCircle, RefreshCw, Trash2, Edit2, Eye, Search, Download, Upload } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import SovereignActionModal from './SovereignActionModal';
import * as XLSX from 'xlsx';
import { supabase } from '../../lib/supabase';

interface SovereignTableProps {
  tableName: string;
  title?: string;
  onView?: (record: any) => void;
  sortColumn?: string;
  ascending?: boolean;
  readOnly?: boolean;
}

export default function SovereignTable({ tableName, title, onView, sortColumn, ascending, readOnly = false }: SovereignTableProps) {
  const { data, schema, loading, error, fetchData, insertRecord, updateRecord, deleteRecord } = useSovereign({ 
    tableName, 
    sortColumn, 
    ascending 
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const baseColumns: ColumnConfig[] = schema?.list_config?.columns || [];

  const columns = useMemo(() => {
    if (!data || data.length === 0) return baseColumns;
    
    const dataKeys = Object.keys(data[0]);
    const existingKeys = new Set(baseColumns.map(c => c.key));
    
    const missingColumns: ColumnConfig[] = dataKeys
      .filter(key => !existingKeys.has(key))
      .map(key => ({
        key,
        label: key, // Use the key as the label for missing columns
        type: key.includes('date') || key.includes('_at') ? 'date' : typeof data[0][key] === 'boolean' ? 'boolean' : 'text'
      }));
      
    return [...baseColumns, ...missingColumns];
  }, [baseColumns, data]);

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    const lowerSearch = searchTerm.toLowerCase();
    return data.filter(item => 
      Object.values(item).some(val => 
        val !== null && val !== undefined && String(val).toLowerCase().includes(lowerSearch)
      )
    );
  }, [data, searchTerm]);

  const handleExport = () => {
    if (!data || data.length === 0) {
      alert('لا توجد بيانات لتصديرها');
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
    XLSX.writeFile(workbook, `${tableName}_export_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`);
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

        const { error } = await supabase.from(tableName).insert(cleanData);
        if (error) throw error;
        
        alert(`تم استيراد ${jsonData.length} سجل بنجاح!`);
        fetchData();
      } else {
        alert('الملف فارغ أو لا يحتوي على بيانات صالحة');
      }
    } catch (error: any) {
      console.error('Import error:', error);
      alert('حدث خطأ أثناء الاستيراد: ' + error.message);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleEdit = (record: any) => {
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا السجل؟')) {
      await deleteRecord(id);
    }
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
    const value = item[col.key];
    if (value === null || value === undefined) return <span className="text-slate-600">-</span>;

    if (col.type === 'date') {
      return format(new Date(value), 'dd MMM yyyy', { locale: ar });
    }
    if (col.type === 'boolean') {
      return value ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-900/30 text-blue-400 border border-blue-900/50">
          نشط
        </span>
      ) : (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-900/30 text-red-400 border border-red-900/50">
          غير نشط
        </span>
      );
    }
    if (col.type === 'badge') {
      let colorClass = 'bg-slate-800 text-slate-300 border-slate-700';
      if (col.variant === 'status') {
        if (value === 'open') colorClass = 'bg-red-900/30 text-red-400 border-red-900/50';
        if (value === 'in_progress') colorClass = 'bg-amber-900/30 text-amber-400 border-amber-900/50';
        if (value === 'resolved' || value === 'active') colorClass = 'bg-emerald-900/30 text-emerald-400 border-emerald-900/50';
        if (value === 'closed') colorClass = 'bg-slate-800 text-slate-400 border-slate-700';
      }
      if (col.variant === 'priority') {
        if (value === 'critical') colorClass = 'bg-red-900/30 text-red-400 border-red-900/50';
        if (value === 'high') colorClass = 'bg-orange-900/30 text-orange-400 border-orange-900/50';
        if (value === 'medium') colorClass = 'bg-blue-900/30 text-blue-400 border-blue-900/50';
        if (value === 'low') colorClass = 'bg-slate-800 text-slate-400 border-slate-700';
      }
      return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${colorClass}`}>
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

  return (
    <div className="bg-slate-900 rounded-2xl shadow-xl border border-slate-800 overflow-hidden flex flex-col h-full animate-in fade-in duration-500">
      {/* Header */}
      <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/50">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            {title || schema?.form_config?.title || tableName}
            {loading && <Loader2 className="w-4 h-4 animate-spin text-slate-500" />}
          </h2>
          <p className="text-sm text-slate-400 mt-1">إدارة السجلات والبيانات</p>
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
            onClick={fetchData} 
            className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors border border-transparent hover:border-slate-700"
            title="تحديث البيانات"
          >
            <RefreshCw className="w-5 h-5" />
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

          {!readOnly && (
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

      {/* Table Area */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-right">
          <thead className="bg-slate-950 text-slate-400 text-xs uppercase font-bold tracking-wider sticky top-0 z-10">
            <tr>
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
                <td colSpan={columns.length + 1} className="px-6 py-12 text-center text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 opacity-50" />
                  جاري تحميل البيانات...
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-6 py-12 text-center text-slate-500">
                  <div className="bg-slate-800/50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                    <AlertCircle className="w-8 h-8 opacity-50" />
                  </div>
                  <p>{searchTerm ? 'لا توجد نتائج مطابقة للبحث' : 'لا توجد سجلات حتى الآن'}</p>
                </td>
              </tr>
            ) : (
              filteredData.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/50 transition-colors group">
                  {columns.map((col) => (
                    <td key={`${item.id}-${col.key}`} className="px-6 py-4 text-slate-300 text-sm whitespace-nowrap">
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
                        <button 
                          onClick={() => handleEdit(item)}
                          className="text-slate-400 hover:text-blue-400 font-medium text-sm transition-colors p-1.5 rounded-lg hover:bg-blue-900/20"
                          title="تعديل"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(item.id)}
                          className="text-slate-400 hover:text-red-400 font-medium text-sm transition-colors p-1.5 rounded-lg hover:bg-red-900/20"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && schema && (
        <SovereignActionModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          tableName={tableName}
          formConfig={schema.form_config}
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
