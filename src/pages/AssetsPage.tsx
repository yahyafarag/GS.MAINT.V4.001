import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';

export default function AssetsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable tableName="maintenance_assets" title="إدارة الأصول" />
    </div>
  );
}
