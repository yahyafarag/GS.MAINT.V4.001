import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';

export default function SectorsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable 
        tableName="sectors" 
        title="إدارة القطاعات" 
        sortColumn="name"
        ascending={true}
      />
    </div>
  );
}
