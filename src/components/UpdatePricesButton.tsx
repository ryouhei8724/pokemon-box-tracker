'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

export function UpdatePricesButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleUpdate = async () => {
    try {
      setLoading(true);
      setMessage(null);

      const response = await fetch('/api/scrape', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        setMessage(`${data.data.count}件の価格を更新しました`);
        // ページをリロードして新しいデータを反映
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setMessage(data.error || '更新に失敗しました');
      }
    } catch (err) {
      setMessage('価格の更新に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      {message && (
        <span className={`text-sm ${message.includes('失敗') ? 'text-red-500' : 'text-green-500'}`}>
          {message}
        </span>
      )}
      <Button
        onClick={handleUpdate}
        disabled={loading}
        variant="outline"
      >
        <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
        {loading ? '更新中...' : '価格を更新'}
      </Button>
    </div>
  );
}
