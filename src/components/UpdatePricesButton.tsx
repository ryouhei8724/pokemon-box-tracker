'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Plus, DollarSign } from 'lucide-react';
import { addBoxMaster, addPriceHistory, getAllBoxMasters } from '@/lib/storage';
import { BoxMaster } from '@/types';

export function UpdatePricesButton() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'add-box' | 'update-price'>('add-box');

  // BOX追加用
  const [boxName, setBoxName] = useState('');
  const [releaseDate, setReleaseDate] = useState('');

  // 価格更新用
  const [selectedMasterId, setSelectedMasterId] = useState<number | null>(null);
  const [shopPrice, setShopPrice] = useState('');
  const [mercariPrice, setMercariPrice] = useState('');

  const [masters, setMasters] = useState<BoxMaster[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const handleOpen = (newMode: 'add-box' | 'update-price') => {
    setMode(newMode);
    if (newMode === 'update-price') {
      setMasters(getAllBoxMasters());
    }
    setOpen(true);
    setMessage(null);
  };

  const handleAddBox = () => {
    if (!boxName.trim()) {
      setMessage('BOX名を入力してください');
      return;
    }

    addBoxMaster(boxName.trim(), null, releaseDate || null);
    setMessage('BOXを追加しました');
    setBoxName('');
    setReleaseDate('');

    setTimeout(() => {
      setOpen(false);
      setMessage(null);
    }, 1000);
  };

  const handleUpdatePrice = () => {
    if (!selectedMasterId) {
      setMessage('BOXを選択してください');
      return;
    }

    const shop = shopPrice ? parseInt(shopPrice, 10) : null;
    const mercari = mercariPrice ? parseInt(mercariPrice, 10) : null;

    if (shop === null && mercari === null) {
      setMessage('少なくとも1つの価格を入力してください');
      return;
    }

    addPriceHistory(selectedMasterId, shop, mercari);
    setMessage('価格を更新しました');
    setSelectedMasterId(null);
    setShopPrice('');
    setMercariPrice('');

    setTimeout(() => {
      setOpen(false);
      setMessage(null);
      window.location.reload();
    }, 1000);
  };

  return (
    <div className="flex items-center gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" onClick={() => handleOpen('add-box')}>
            <Plus className="h-4 w-4 mr-2" />
            BOXマスタ追加
          </Button>
        </DialogTrigger>
        <DialogTrigger asChild>
          <Button variant="outline" onClick={() => handleOpen('update-price')}>
            <DollarSign className="h-4 w-4 mr-2" />
            価格を更新
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mode === 'add-box' ? 'BOXマスタを追加' : '価格を更新'}
            </DialogTitle>
          </DialogHeader>

          {mode === 'add-box' ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="box-name">BOX名</Label>
                <Input
                  id="box-name"
                  placeholder="例: ポケモンカード151"
                  value={boxName}
                  onChange={(e) => setBoxName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="release-date">発売日（任意）</Label>
                <Input
                  id="release-date"
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                />
              </div>
              {message && (
                <div className={`text-sm ${message.includes('追加') ? 'text-green-500' : 'text-red-500'}`}>
                  {message}
                </div>
              )}
              <Button onClick={handleAddBox} className="w-full">
                追加
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="select-box">BOXを選択</Label>
                <select
                  id="select-box"
                  className="w-full p-2 border rounded-md"
                  value={selectedMasterId ?? ''}
                  onChange={(e) => setSelectedMasterId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">選択してください</option>
                  {masters.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="shop-price">カードショップ買取価格</Label>
                  <Input
                    id="shop-price"
                    type="number"
                    placeholder="例: 8000"
                    value={shopPrice}
                    onChange={(e) => setShopPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mercari-price">メルカリ相場</Label>
                  <Input
                    id="mercari-price"
                    type="number"
                    placeholder="例: 9500"
                    value={mercariPrice}
                    onChange={(e) => setMercariPrice(e.target.value)}
                  />
                </div>
              </div>
              {message && (
                <div className={`text-sm ${message.includes('更新') ? 'text-green-500' : 'text-red-500'}`}>
                  {message}
                </div>
              )}
              <Button onClick={handleUpdatePrice} className="w-full">
                価格を更新
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
