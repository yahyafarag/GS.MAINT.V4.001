export interface UserProfile {
  id: string;
  full_name: string;
  role: 'admin' | 'manager' | 'technician';
  sector_id?: string;
  area_id?: string;
  branch_id?: string;
}

// --- Sovereign Engine Types ---

export interface FormField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'boolean' | 'image';
  required?: boolean;
  options?: string[]; // For static dropdowns
  dataSource?: string; // For dynamic dropdowns (e.g., 'sectors', 'branches')
  dataLabel?: string; // Column to display in dropdown (e.g., 'name', 'full_name')
  placeholder?: string;
}

export interface FormConfig {
  title: string;
  fields: FormField[];
  requires_location?: boolean;
}

export interface ColumnConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'badge' | 'boolean' | 'image' | 'stars' | 'currency';
  variant?: 'status' | 'priority'; // For badges
  hidden?: boolean;
}

export interface ListConfig {
  title: string;
  columns: ColumnConfig[];
}

export interface UISchema {
  id: string;
  table_name: string;
  form_config: FormConfig;
  list_config: ListConfig;
}
