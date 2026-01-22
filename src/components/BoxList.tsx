'use client';

import { useEffect, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OwnedBoxWithDetails } from '@/types';
import { Pencil, Trash2, TrendingUp, Download } from 'lucide-react';
import { EditBoxDialog } from './EditBoxDialog';
import { PriceChartDialog } from './PriceChartDialog';

interface BoxListProps {
  onRefresh?: () => void;
}

export function BoxList({ onRefresh }: BoxListProps) {
  const [boxes, setBoxes] = useState<OwnedBoxWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBox, setEditingBox] = useState<OwnedBoxWithDetails | null>(null);
  const [chartBox, setChartBox] = useState<OwnedBoxWithDetails | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  useEffect(() => {
    fetchBoxes();
  }, []);

  const fetchBoxes = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/boxes');
      const data = await response.json();

      if (data.success) {
        setBoxes(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch boxes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/boxes/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        setBoxes(boxes.filter(box => box.id !== id));
        setDeleteConfirm(null);
        onRefresh?.();
      }
    } catch (err) {
      console.error('Failed to delete box:', err);
    }
  };

  const handleEditComplete = () => {
    setEditingBox(null);
    fetchBoxes();
    onRefresh?.();
  };

  const formatPrice = (price: number | null) => {
    if (price === null) return '-';
    return new Intl.NumberFormat('ja-JP', {
      style: 'currency',
      currency: 'JPY',
    }).format(price);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('ja-JP');
  };

  const calculateProfit = (box: OwnedBoxWithDetails) => {
    if (!box.purchase_price || !box.current_shop_price) return null;
    return (box.current_shop_price - box.purchase_price) * box.quantity;
  };

  const calculateTotalValue = (box: OwnedBoxWithDetails) => {
    if (!box.current_shop_price) return null;
    return box.current_shop_price * box.quantity;
  };

  const exportToCsv = () => {
    const headers = ['BOX名', '数量', '購入価格', '購入日', '現在買取価格', 'メルカリ価格', '評価額', '損益', 'メモ'];
    const rows = boxes.map(box => {
      const profit = calculateProfit(box);
      const totalValue = calculateTotalValue(box);
      return [
        box.box_name,
        box.quantity,
        box.purchase_price ?? '',
        box.purchase_date ?? '',
        box.current_shop_price ?? '',
        box.current_mercari_price ?? '',
        totalValue ?? '',
        profit ?? '',
        box.notes ?? '',
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const bom = '\uFEFF';
    const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pokemon-box-list-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>BOX名</TableHead>
              <TableHead>数量</TableHead>
              <TableHead>購入価格</TableHead>
              <TableHead>現在価格</TableHead>
              <TableHead>評価額</TableHead>
              <TableHead>損益</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[...Array(3)].map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={7}>
                  <div className="animate-pulse h-12 bg-muted rounded" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (boxes.length === 0) {
    return (
      <div className="border rounded-lg p-8 text-center text-muted-foreground">
        BOXがまだ登録されていません。上のフォームから追加してください。
      </div>
    );
  }

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button variant="outline" onClick={exportToCsv}>
          <Download className="h-4 w-4 mr-2" />
          CSV出力
        </Button>
      </div>
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[200px]">BOX名</TableHead>
              <TableHead className="text-center">数量</TableHead>
              <TableHead className="text-right">購入価格</TableHead>
              <TableHead className="text-right">現在買取価格</TableHead>
              <TableHead className="text-right">評価額</TableHead>
              <TableHead className="text-right">損益</TableHead>
              <TableHead className="text-center">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {boxes.map((box) => {
              const profit = calculateProfit(box);
              const totalValue = calculateTotalValue(box);
              const isProfit = profit !== null && profit >= 0;

              return (
                <TableRow key={box.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {box.image_url ? (
                        <img
                          src={box.image_url}
                          alt={box.box_name}
                          className="w-10 h-10 object-cover rounded"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-muted rounded flex items-center justify-center text-xs">
                          N/A
                        </div>
                      )}
                      <div>
                        <span className="font-medium">{box.box_name}</span>
                        {box.purchase_date && (
                          <div className="text-xs text-muted-foreground">
                            購入日: {formatDate(box.purchase_date)}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="secondary">{box.quantity}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatPrice(box.purchase_price)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatPrice(box.current_shop_price)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatPrice(totalValue)}
                  </TableCell>
                  <TableCell className={`text-right font-medium ${
                    profit === null ? '' : isProfit ? 'text-green-500' : 'text-red-500'
                  }`}>
                    {profit !== null ? (
                      <>
                        {isProfit ? '+' : ''}{formatPrice(profit)}
                      </>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setChartBox(box)}
                        title="価格推移"
                      >
                        <TrendingUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingBox(box)}
                        title="編集"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {deleteConfirm === box.id ? (
                        <div className="flex gap-1">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(box.id)}
                          >
                            削除
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteConfirm(null)}
                          >
                            取消
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteConfirm(box.id)}
                          title="削除"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {editingBox && (
        <EditBoxDialog
          box={editingBox}
          open={true}
          onClose={() => setEditingBox(null)}
          onSave={handleEditComplete}
        />
      )}

      {chartBox && (
        <PriceChartDialog
          box={chartBox}
          open={true}
          onClose={() => setChartBox(null)}
        />
      )}
    </>
  );
}
