import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { UISchema } from '../types';

interface UseSovereignOptions {
  tableName: string;
}

export function useSovereign({ tableName, sortColumn = 'created_at', ascending = false }: { tableName: string; sortColumn?: string; ascending?: boolean }) {
  const [data, setData] = useState<any[]>([]);
  const [schema, setSchema] = useState<UISchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch Schema and Data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch UI Schema (The Map)
      const { data: schemaData, error: schemaError } = await supabase
        .from('ui_schemas')
        .select('*')
        .eq('table_name', tableName)
        .single();

      if (schemaError) {
        console.warn(`Sovereign Engine: No schema found for ${tableName}. UI will be empty.`);
      } else {
        setSchema(schemaData);
      }

      // 2. Fetch Actual Data (The Content)
      let query = supabase.from(tableName).select('*');
      
      // Apply sorting only if a column is specified
      if (sortColumn) {
        query = query.order(sortColumn, { ascending });
      }

      const { data: tableData, error: tableError } = await query;

      if (tableError) throw new Error(tableError.message);
      setData(tableData || []);

    } catch (err: any) {
      console.error('Sovereign Engine Critical Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tableName, sortColumn, ascending]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- CRUD Operations ---

  const insertRecord = async (record: any) => {
    try {
      const { error } = await supabase.from(tableName).insert([record]);
      if (error) throw error;
      await fetchData(); // Auto-refresh
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updateRecord = async (id: string, updates: any) => {
    try {
      const { error } = await supabase.from(tableName).update(updates).eq('id', id);
      if (error) throw error;
      await fetchData(); // Auto-refresh
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const deleteRecord = async (id: string) => {
    try {
      const { error } = await supabase.from(tableName).delete().eq('id', id);
      if (error) throw error;
      await fetchData(); // Auto-refresh
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  return {
    data,
    schema,
    loading,
    error,
    fetchData,
    insertRecord,
    updateRecord,
    deleteRecord
  };
}
