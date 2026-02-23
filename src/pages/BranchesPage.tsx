import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';

export default function BranchesPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable tableName="branches" title="إدارة الفروع" />
    </div>
  );
}
