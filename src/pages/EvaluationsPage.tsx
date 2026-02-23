import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';

export default function EvaluationsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable 
        tableName="ticket_evaluations_view" 
        title="تقييمات الجودة" 
        sortColumn="closed_at"
        readOnly={true}
      />
    </div>
  );
}
