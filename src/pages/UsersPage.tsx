import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';

export default function UsersPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable tableName="profiles" title="فريق العمل" />
    </div>
  );
}
