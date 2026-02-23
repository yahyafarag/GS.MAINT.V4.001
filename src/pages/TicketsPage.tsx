import React from 'react';
import SovereignTable from '../components/engine/SovereignTable';
import { useNavigate } from 'react-router-dom';

export default function TicketsPage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SovereignTable 
        tableName="tickets" 
        title="إدارة البلاغات"
        onView={(record) => navigate(`/tickets/${record.id}`)}
      />
    </div>
  );
}
