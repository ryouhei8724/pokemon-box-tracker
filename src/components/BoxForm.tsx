'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BoxMaster } from '@/types';
import { Plus, Search, X } from 'lucide-react';

interface BoxFormProps {
  onAdd?: () => void;
}

export function BoxForm({ onAdd }: BoxFormProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BoxMaster[]>([]);
  const [selectedBox, setSelectedBox] = useState<BoxMaster | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // デバウンス検索
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/box-master?q=${encodeURIComponent(searchQuery)}`);
        const data = await response.json();
        if (data.success) {
          setSearchResults(data.data);
        }
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectBox = (box: BoxMaster) => {
    setSelectedBox(box);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBox) {
      setError('BOXを選択してください');
      return;
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty < 1) {
      setError('数量は1以上の整数を入力してください');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/boxes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          box_master_id: selectedBox.id,
          quantity: qty,
          purchase_price: purchasePrice ? parseInt(purchasePrice, 10) : null,
          purchase_date: purchaseDate || null,
          notes: notes || null,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // フォームをリセット
        setSelectedBox(null);
        setQuantity('1');
        setPurchasePrice('');
        setPurchaseDate('');
        setNotes('');
        onAdd?.();
      } else {
        setError(data.error || '追加に失敗しました');
      }
    } catch (err) {
      setError('追加に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          BOXを追加
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* BOX検索・選択 */}
          <div className="space-y-2">
            <Label>BOX名</Label>
            {selectedBox ? (
              <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
                {selectedBox.image_url && (
                  <img
                    src={selectedBox.image_url}
                    alt={selectedBox.name}
                    className="w-10 h-10 object-cover rounded"
                  />
                )}
                <span className="flex-1 font-medium">{selectedBox.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedBox(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="BOX名を検索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
                {searchResults.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {searchResults.map((box) => (
                      <button
                        key={box.id}
                        type="button"
                        className="w-full flex items-center gap-2 p-2 hover:bg-muted text-left"
                        onClick={() => handleSelectBox(box)}
                      >
                        {box.image_url && (
                          <img
                            src={box.image_url}
                            alt={box.name}
                            className="w-8 h-8 object-cover rounded"
                          />
                        )}
                        <span>{box.name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {searching && (
                  <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg p-4 text-center text-muted-foreground">
                    検索中...
                  </div>
                )}
                {searchQuery && !searching && searchResults.length === 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg p-4 text-center text-muted-foreground">
                    該当するBOXが見つかりません。先に「価格を更新」ボタンでデータを取得してください。
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 数量・価格等 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">数量</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchasePrice">購入価格（円）</Label>
              <Input
                id="purchasePrice"
                type="number"
                min="0"
                placeholder="例: 5500"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="purchaseDate">購入日</Label>
            <Input
              id="purchaseDate"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">メモ</Label>
            <Input
              id="notes"
              placeholder="任意のメモ"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && (
            <div className="text-red-500 text-sm">{error}</div>
          )}

          <Button type="submit" disabled={loading || !selectedBox} className="w-full">
            {loading ? '追加中...' : 'BOXを追加'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
