'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PriceChart } from './PriceChart';
import { OwnedBoxWithDetails } from '@/types';

interface PriceChartDialogProps {
  box: OwnedBoxWithDetails;
  open: boolean;
  onClose: () => void;
}

type Period = 7 | 30 | 90 | 365;

export function PriceChartDialog({ box, open, onClose }: PriceChartDialogProps) {
  const [period, setPeriod] = useState<Period>(30);

  const periods: { label: string; value: Period }[] = [
    { label: '1週間', value: 7 },
    { label: '1ヶ月', value: 30 },
    { label: '3ヶ月', value: 90 },
    { label: '全期間', value: 365 },
  ];

  const formatPrice = (price: number | null) => {
    if (price === null) return '-';
    return new Intl.NumberFormat('ja-JP', {
      style: 'currency',
      currency: 'JPY',
    }).format(price);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>価格推移</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* BOX情報 */}
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-md">
            {box.image_url && (
              <img
                src={box.image_url}
                alt={box.box_name}
                className="w-12 h-12 object-cover rounded"
              />
            )}
            <div>
              <div className="font-medium">{box.box_name}</div>
              <div className="text-sm text-muted-foreground">
                現在買取価格: {formatPrice(box.current_shop_price)}
              </div>
            </div>
          </div>

          {/* 期間選択 */}
          <div className="flex gap-2">
            {periods.map((p) => (
              <Button
                key={p.value}
                variant={period === p.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPeriod(p.value)}
              >
                {p.label}
              </Button>
            ))}
          </div>

          {/* チャート */}
          <PriceChart boxMasterId={box.box_master_id} days={period} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
