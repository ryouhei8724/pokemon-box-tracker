'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { OwnedBoxWithDetails } from '@/types';
import Link from 'next/link';
import { getOwnedBoxes } from '@/lib/storage';

export function RecentBoxes() {
  const [boxes, setBoxes] = useState<OwnedBoxWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBoxes();
  }, []);

  const fetchBoxes = () => {
    setLoading(true);
    const allBoxes = getOwnedBoxes();
    setBoxes(allBoxes.slice(0, 5)); // 最新5件のみ表示
    setLoading(false);
  };

  const formatPrice = (price: number | null) => {
    if (price === null) return '-';
    return new Intl.NumberFormat('ja-JP', {
      style: 'currency',
      currency: 'JPY',
    }).format(price);
  };

  const calculateProfit = (box: OwnedBoxWithDetails) => {
    if (!box.purchase_price || !box.current_shop_price) return null;
    return (box.current_shop_price - box.purchase_price) * box.quantity;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>最近追加したBOX</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-4">
                <div className="w-16 h-16 bg-muted rounded" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 bg-muted rounded" />
                  <div className="h-3 w-24 bg-muted rounded" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (boxes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>最近追加したBOX</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            BOXがまだ登録されていません。
            <Link href="/boxes" className="text-primary hover:underline ml-1">
              BOX管理
            </Link>
            から追加してください。
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>最近追加したBOX</CardTitle>
        <Link href="/boxes" className="text-sm text-primary hover:underline">
          すべて見る
        </Link>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {boxes.map((box) => {
            const profit = calculateProfit(box);
            const isProfit = profit !== null && profit >= 0;

            return (
              <div
                key={box.id}
                className="flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                {box.image_url ? (
                  <img
                    src={box.image_url}
                    alt={box.box_name}
                    className="w-16 h-16 object-cover rounded"
                  />
                ) : (
                  <div className="w-16 h-16 bg-muted rounded flex items-center justify-center text-muted-foreground text-xs">
                    No Image
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium truncate">{box.box_name}</h3>
                  <div className="flex gap-2 mt-1">
                    <Badge variant="outline">{box.quantity}個</Badge>
                    <span className="text-sm text-muted-foreground">
                      買取: {formatPrice(box.current_shop_price)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-muted-foreground">
                    購入: {formatPrice(box.purchase_price)}
                  </div>
                  {profit !== null && (
                    <div className={`text-sm font-medium ${isProfit ? 'text-green-500' : 'text-red-500'}`}>
                      {isProfit ? '+' : ''}{formatPrice(profit)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
