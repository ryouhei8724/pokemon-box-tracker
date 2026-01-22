// BOXマスタ（Altemaから取得）
export interface BoxMaster {
  id: number;
  name: string;
  image_url: string | null;
  release_date: string | null;
  created_at: string;
}

// 保有BOX
export interface OwnedBox {
  id: number;
  box_master_id: number;
  quantity: number;
  purchase_price: number | null;
  purchase_date: string | null;
  notes: string | null;
  created_at: string;
}

// 保有BOX（詳細情報付き）
export interface OwnedBoxWithDetails extends OwnedBox {
  box_name: string;
  image_url: string | null;
  current_shop_price: number | null;
  current_mercari_price: number | null;
}

// 価格履歴
export interface PriceHistory {
  id: number;
  box_master_id: number;
  shop_price: number | null;
  mercari_price: number | null;
  fetched_at: string;
}

// スクレイピングで取得するBOX情報
export interface ScrapedBoxData {
  name: string;
  image_url: string | null;
  shop_price: number | null;
  mercari_price: number | null;
  release_date: string | null;
}

// ダッシュボード用の集計データ
export interface DashboardSummary {
  totalPurchasePrice: number;
  totalCurrentValue: number;
  totalProfit: number;
  profitPercentage: number;
  boxCount: number;
  totalQuantity: number;
}

// API レスポンス型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// BOX追加フォームのデータ
export interface AddBoxFormData {
  box_master_id: number;
  quantity: number;
  purchase_price: number | null;
  purchase_date: string | null;
  notes: string | null;
}

// BOX編集フォームのデータ
export interface EditBoxFormData extends AddBoxFormData {
  id: number;
}

// 価格チャート用データ
export interface ChartDataPoint {
  date: string;
  shop_price: number | null;
  mercari_price: number | null;
}
