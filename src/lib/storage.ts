// ローカルストレージベースのデータ管理

import { BoxMaster, OwnedBox, OwnedBoxWithDetails, PriceHistory, DashboardSummary } from '@/types';

const STORAGE_KEYS = {
  BOX_MASTER: 'pokemon-box-tracker-masters',
  OWNED_BOXES: 'pokemon-box-tracker-owned',
  PRICE_HISTORY: 'pokemon-box-tracker-prices',
} as const;

// ユーティリティ
function generateId(): number {
  return Date.now() + Math.floor(Math.random() * 1000);
}

function getFromStorage<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function saveToStorage<T>(key: string, data: T[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(data));
}

// BOXマスタ関連
export function getAllBoxMasters(): BoxMaster[] {
  return getFromStorage<BoxMaster>(STORAGE_KEYS.BOX_MASTER).sort((a, b) =>
    a.name.localeCompare(b.name, 'ja')
  );
}

export function getBoxMasterById(id: number): BoxMaster | undefined {
  const masters = getFromStorage<BoxMaster>(STORAGE_KEYS.BOX_MASTER);
  return masters.find(m => m.id === id);
}

export function searchBoxMasters(query: string): BoxMaster[] {
  const masters = getFromStorage<BoxMaster>(STORAGE_KEYS.BOX_MASTER);
  const lowerQuery = query.toLowerCase();
  return masters
    .filter(m => m.name.toLowerCase().includes(lowerQuery))
    .sort((a, b) => a.name.localeCompare(b.name, 'ja'))
    .slice(0, 20);
}

export function addBoxMaster(
  name: string,
  imageUrl: string | null = null,
  releaseDate: string | null = null
): BoxMaster {
  const masters = getFromStorage<BoxMaster>(STORAGE_KEYS.BOX_MASTER);

  // 既存のものがあれば更新
  const existing = masters.find(m => m.name === name);
  if (existing) {
    existing.image_url = imageUrl ?? existing.image_url;
    existing.release_date = releaseDate ?? existing.release_date;
    saveToStorage(STORAGE_KEYS.BOX_MASTER, masters);
    return existing;
  }

  const newMaster: BoxMaster = {
    id: generateId(),
    name,
    image_url: imageUrl,
    release_date: releaseDate,
    created_at: new Date().toISOString(),
  };

  masters.push(newMaster);
  saveToStorage(STORAGE_KEYS.BOX_MASTER, masters);
  return newMaster;
}

// 保有BOX関連
export function getOwnedBoxes(): OwnedBoxWithDetails[] {
  const owned = getFromStorage<OwnedBox>(STORAGE_KEYS.OWNED_BOXES);
  const masters = getFromStorage<BoxMaster>(STORAGE_KEYS.BOX_MASTER);
  const prices = getFromStorage<PriceHistory>(STORAGE_KEYS.PRICE_HISTORY);

  return owned
    .map(box => {
      const master = masters.find(m => m.id === box.box_master_id);
      if (!master) return null;

      // 最新の価格を取得
      const latestPrice = prices
        .filter(p => p.box_master_id === box.box_master_id)
        .sort((a, b) => new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime())[0];

      return {
        ...box,
        box_name: master.name,
        image_url: master.image_url,
        current_shop_price: latestPrice?.shop_price ?? null,
        current_mercari_price: latestPrice?.mercari_price ?? null,
      } as OwnedBoxWithDetails;
    })
    .filter((box): box is OwnedBoxWithDetails => box !== null)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function getOwnedBoxById(id: number): OwnedBoxWithDetails | undefined {
  const boxes = getOwnedBoxes();
  return boxes.find(b => b.id === id);
}

export function addOwnedBox(
  boxMasterId: number,
  quantity: number,
  purchasePrice: number | null,
  purchaseDate: string | null,
  notes: string | null
): OwnedBox {
  const owned = getFromStorage<OwnedBox>(STORAGE_KEYS.OWNED_BOXES);

  const newBox: OwnedBox = {
    id: generateId(),
    box_master_id: boxMasterId,
    quantity,
    purchase_price: purchasePrice,
    purchase_date: purchaseDate,
    notes,
    created_at: new Date().toISOString(),
  };

  owned.push(newBox);
  saveToStorage(STORAGE_KEYS.OWNED_BOXES, owned);
  return newBox;
}

export function updateOwnedBox(
  id: number,
  quantity: number,
  purchasePrice: number | null,
  purchaseDate: string | null,
  notes: string | null
): boolean {
  const owned = getFromStorage<OwnedBox>(STORAGE_KEYS.OWNED_BOXES);
  const index = owned.findIndex(b => b.id === id);

  if (index === -1) return false;

  owned[index] = {
    ...owned[index],
    quantity,
    purchase_price: purchasePrice,
    purchase_date: purchaseDate,
    notes,
  };

  saveToStorage(STORAGE_KEYS.OWNED_BOXES, owned);
  return true;
}

export function deleteOwnedBox(id: number): boolean {
  const owned = getFromStorage<OwnedBox>(STORAGE_KEYS.OWNED_BOXES);
  const filtered = owned.filter(b => b.id !== id);

  if (filtered.length === owned.length) return false;

  saveToStorage(STORAGE_KEYS.OWNED_BOXES, filtered);
  return true;
}

// 価格履歴関連
export function addPriceHistory(
  boxMasterId: number,
  shopPrice: number | null,
  mercariPrice: number | null
): PriceHistory {
  const prices = getFromStorage<PriceHistory>(STORAGE_KEYS.PRICE_HISTORY);

  const newPrice: PriceHistory = {
    id: generateId(),
    box_master_id: boxMasterId,
    shop_price: shopPrice,
    mercari_price: mercariPrice,
    fetched_at: new Date().toISOString(),
  };

  prices.push(newPrice);
  saveToStorage(STORAGE_KEYS.PRICE_HISTORY, prices);
  return newPrice;
}

export function getPriceHistory(boxMasterId: number, days: number = 30): PriceHistory[] {
  const prices = getFromStorage<PriceHistory>(STORAGE_KEYS.PRICE_HISTORY);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  return prices
    .filter(p =>
      p.box_master_id === boxMasterId &&
      new Date(p.fetched_at) >= cutoffDate
    )
    .sort((a, b) => new Date(a.fetched_at).getTime() - new Date(b.fetched_at).getTime());
}

export function getLatestPrice(boxMasterId: number): PriceHistory | undefined {
  const prices = getFromStorage<PriceHistory>(STORAGE_KEYS.PRICE_HISTORY);
  return prices
    .filter(p => p.box_master_id === boxMasterId)
    .sort((a, b) => new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime())[0];
}

// ダッシュボード用集計
export function getDashboardSummary(): DashboardSummary {
  const boxes = getOwnedBoxes();

  let totalPurchasePrice = 0;
  let totalCurrentValue = 0;
  let totalQuantity = 0;

  for (const box of boxes) {
    totalQuantity += box.quantity;
    if (box.purchase_price) {
      totalPurchasePrice += box.purchase_price * box.quantity;
    }
    if (box.current_shop_price) {
      totalCurrentValue += box.current_shop_price * box.quantity;
    }
  }

  const totalProfit = totalCurrentValue - totalPurchasePrice;
  const profitPercentage = totalPurchasePrice > 0
    ? (totalProfit / totalPurchasePrice) * 100
    : 0;

  return {
    totalPurchasePrice,
    totalCurrentValue,
    totalProfit,
    profitPercentage,
    boxCount: boxes.length,
    totalQuantity,
  };
}

// データのエクスポート/インポート
export function exportAllData(): string {
  return JSON.stringify({
    masters: getFromStorage(STORAGE_KEYS.BOX_MASTER),
    owned: getFromStorage(STORAGE_KEYS.OWNED_BOXES),
    prices: getFromStorage(STORAGE_KEYS.PRICE_HISTORY),
    exportedAt: new Date().toISOString(),
  }, null, 2);
}

export function importAllData(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (data.masters) saveToStorage(STORAGE_KEYS.BOX_MASTER, data.masters);
    if (data.owned) saveToStorage(STORAGE_KEYS.OWNED_BOXES, data.owned);
    if (data.prices) saveToStorage(STORAGE_KEYS.PRICE_HISTORY, data.prices);
    return true;
  } catch {
    return false;
  }
}

// 初期サンプルデータ（必要に応じて）
export function initializeSampleData(): void {
  const masters = getFromStorage<BoxMaster>(STORAGE_KEYS.BOX_MASTER);
  if (masters.length > 0) return; // 既にデータがある場合はスキップ

  // サンプルのBOXマスタを追加
  const sampleMasters: Omit<BoxMaster, 'id' | 'created_at'>[] = [
    { name: 'ポケモンカード151', image_url: null, release_date: '2023-06-16' },
    { name: '黒炎の支配者', image_url: null, release_date: '2023-07-28' },
    { name: 'レイジングサーフ', image_url: null, release_date: '2023-09-22' },
    { name: '古代の咆哮', image_url: null, release_date: '2023-10-27' },
    { name: '未来の一閃', image_url: null, release_date: '2023-10-27' },
    { name: 'シャイニートレジャーex', image_url: null, release_date: '2023-12-01' },
    { name: 'ワイルドフォース', image_url: null, release_date: '2024-01-26' },
    { name: 'サイバージャッジ', image_url: null, release_date: '2024-01-26' },
    { name: 'クリムゾンヘイズ', image_url: null, release_date: '2024-03-22' },
    { name: '変幻の仮面', image_url: null, release_date: '2024-04-26' },
  ];

  for (const master of sampleMasters) {
    addBoxMaster(master.name, master.image_url, master.release_date);
  }
}
