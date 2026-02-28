import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/src/shared/lib/supabase';
import { UISchema } from '@/src/shared/types';

interface UseSovereignOptions {
  tableName: string;
}

export function useSovereign({ 
  tableName, 
  sortColumn = 'created_at', 
  ascending = false, 
  selectQuery = '*',
  page = 1,
  pageSize = 10,
  filters = {},
  searchTerm = '',
  enableRealtime = false
}: { 
  tableName: string; 
  sortColumn?: string; 
  ascending?: boolean; 
  selectQuery?: string;
  page?: number;
  pageSize?: number;
  filters?: Record<string, any>;
  searchTerm?: string;
  enableRealtime?: boolean;
}) {
  const [data, setData] = useState<any[]>([]);
  const [schema, setSchema] = useState<UISchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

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
      let query = supabase
        .from(tableName)
        .select(selectQuery, { count: 'exact' });
      
      // Apply sorting only if a column is specified
      if (sortColumn) {
        query = query.order(sortColumn, { ascending });
      }

      // Apply Filters
      Object.entries(filters).forEach(([key, value]) => {
        if (!value) return;
        if (typeof value === 'object' && (value.start || value.end)) {
          // Date Range
          if (value.start) query = query.gte(key, value.start);
          if (value.end) {
            const endDate = new Date(value.end);
            endDate.setDate(endDate.getDate() + 1);
            query = query.lt(key, endDate.toISOString());
          }
        } else if (typeof value === 'object' && value.like) {
          // Partial Match (Text)
          query = query.ilike(key, `%${value.like}%`);
        } else {
          // Exact Match
          query = query.eq(key, value);
        }
      });

      // Apply Search Term (Basic implementation: search 'title', 'name', 'description' if they exist in schema)
      if (searchTerm && schemaData?.list_config?.columns) {
        const searchColumns = schemaData.list_config.columns
          .filter((col: any) => col.type === 'text')
          .map((col: any) => `${col.key}.ilike.%${searchTerm}%`);
        
        if (searchColumns.length > 0) {
          query = query.or(searchColumns.join(','));
        }
      }

      // Apply pagination
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data: tableData, error: tableError, count } = await query;

      if (tableError) throw new Error(tableError.message);
      
      setData(tableData || []);
      setTotalCount(count || 0);

    } catch (err: any) {
      console.error('Sovereign Engine Critical Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tableName, sortColumn, ascending, page, pageSize, selectQuery, JSON.stringify(filters), searchTerm]);

  useEffect(() => {
    fetchData();

    let channel: any;

    if (enableRealtime) {
      channel = supabase
        .channel(`sovereign-${tableName}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: tableName },
          () => {
            fetchData();
          }
        )
        .subscribe();
    }

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [fetchData, enableRealtime, tableName]);

  const fetchAllData = async () => {
    try {
      let query = supabase.from(tableName).select(selectQuery);
      
      if (sortColumn) {
        query = query.order(sortColumn, { ascending });
      }

      Object.entries(filters).forEach(([key, value]) => {
        if (!value) return;
        if (typeof value === 'object' && (value.start || value.end)) {
          if (value.start) query = query.gte(key, value.start);
          if (value.end) {
            const endDate = new Date(value.end);
            endDate.setDate(endDate.getDate() + 1);
            query = query.lt(key, endDate.toISOString());
          }
        } else if (typeof value === 'object' && value.like) {
          query = query.ilike(key, `%${value.like}%`);
        } else {
          query = query.eq(key, value);
        }
      });

      if (searchTerm && schema?.list_config?.columns) {
        const searchColumns = schema.list_config.columns
          .filter((col: any) => col.type === 'text')
          .map((col: any) => `${col.key}.ilike.%${searchTerm}%`);
        
        if (searchColumns.length > 0) {
          query = query.or(searchColumns.join(','));
        }
      }

      const { data: allData, error: allDataError } = await query;
      if (allDataError) throw allDataError;
      return allData || [];
    } catch (err) {
      console.error('Export fetch error:', err);
      return [];
    }
  };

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

  const bulkDelete = async (ids: string[]) => {
    try {
      const { error } = await supabase.from(tableName).delete().in('id', ids);
      if (error) throw error;
      await fetchData(); // Auto-refresh
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const bulkUpdate = async (ids: string[], updates: any) => {
    try {
      const { error } = await supabase.from(tableName).update(updates).in('id', ids);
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
    totalCount,
    fetchData,
    fetchAllData,
    insertRecord,
    updateRecord,
    deleteRecord,
    bulkDelete,
    bulkUpdate
  };
}
