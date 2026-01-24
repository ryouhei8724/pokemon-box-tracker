'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OwnedBoxWithDetails } from '@/types';
import { updateOwnedBox } from '@/lib/storage';

interface EditBoxDialogProps {
  box: OwnedBoxWithDetails;
  open: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function EditBoxDialog({ box, open, onClose, onSave }: EditBoxDialogProps) {
  const [quantity, setQuantity] = useState(box.quantity.toString());
  const [purchasePrice, setPurchasePrice] = useState(box.purchase_price?.toString() || '');
  const [purchaseDate, setPurchaseDate] = useState(box.purchase_date || '');
  const [notes, setNotes] = useState(box.notes || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty < 1) {
      setError('数量は1以上の整数を入力してください');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const success = updateOwnedBox(
        box.id,
        qty,
        purchasePrice ? parseInt(purchasePrice, 10) : null,
        purchaseDate || null,
        notes || null
      );

      if (success) {
        onSave();
      } else {
        setError('更新に失敗しました');
      }
    } catch {
      setError('更新に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>BOXを編集</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-md">
            {box.image_url && (
              <img
                src={box.image_url}
                alt={box.box_name}
                className="w-12 h-12 object-cover rounded"
              />
            )}
            <span className="font-medium">{box.box_name}</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-quantity">数量</Label>
              <Input
                id="edit-quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-purchasePrice">購入価格（円）</Label>
              <Input
                id="edit-purchasePrice"
                type="number"
                min="0"
                placeholder="例: 5500"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-purchaseDate">購入日</Label>
            <Input
              id="edit-purchaseDate"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-notes">メモ</Label>
            <Input
              id="edit-notes"
              placeholder="任意のメモ"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && (
            <div className="text-red-500 text-sm">{error}</div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              キャンセル
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? '保存中...' : '保存'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
