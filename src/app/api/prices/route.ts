import { NextRequest, NextResponse } from 'next/server';
import { getPriceHistory, getLatestPrice } from '@/lib/db';
import { ApiResponse, PriceHistory, ChartDataPoint } from '@/types';

// GET: 価格履歴を取得
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const boxMasterId = searchParams.get('box_master_id');
    const days = searchParams.get('days') || '30';

    if (!boxMasterId) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'box_master_id is required',
      }, { status: 400 });
    }

    const id = parseInt(boxMasterId, 10);
    const daysNum = parseInt(days, 10);

    if (isNaN(id) || isNaN(daysNum)) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Invalid parameters',
      }, { status: 400 });
    }

    const history = getPriceHistory(id, daysNum) as PriceHistory[];

    // チャート用にデータを整形
    const chartData: ChartDataPoint[] = history.map(h => ({
      date: h.fetched_at.split('T')[0],
      shop_price: h.shop_price,
      mercari_price: h.mercari_price,
    }));

    return NextResponse.json<ApiResponse<{ history: PriceHistory[]; chartData: ChartDataPoint[] }>>({
      success: true,
      data: { history, chartData },
    });
  } catch (error) {
    console.error('Error fetching price history:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to fetch price history',
    }, { status: 500 });
  }
}
