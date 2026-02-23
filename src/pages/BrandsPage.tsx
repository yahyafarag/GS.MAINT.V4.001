import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';

export default function BrandsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable 
        tableName="brands" 
        title="العلامات التجارية" 
        sortColumn="name"
        ascending={true}
      />
    </div>
  );
}
