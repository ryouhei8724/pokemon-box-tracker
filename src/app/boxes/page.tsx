'use client';

import { useState, useCallback } from 'react';
import { BoxForm } from '@/components/BoxForm';
import { BoxList } from '@/components/BoxList';
import { UpdatePricesButton } from '@/components/UpdatePricesButton';

export default function BoxesPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">BOX管理</h1>
        <UpdatePricesButton />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <BoxForm onAdd={handleRefresh} />
        </div>
        <div className="lg:col-span-2">
          <BoxList key={refreshKey} onRefresh={handleRefresh} />
        </div>
      </div>
    </div>
  );
}
