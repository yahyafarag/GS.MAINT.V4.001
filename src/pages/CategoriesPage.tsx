import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';

export default function CategoriesPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable 
        tableName="fault_categories" 
        title="تصنيفات الأعطال" 
        sortColumn="name"
        ascending={true}
      />
    </div>
  );
}
