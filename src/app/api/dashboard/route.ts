import { NextResponse } from 'next/server';
import { getDashboardSummary } from '@/lib/db';
import { ApiResponse, DashboardSummary } from '@/types';

// GET: ダッシュボードの集計データを取得
export async function GET() {
  try {
    const summary = getDashboardSummary();

    return NextResponse.json<ApiResponse<DashboardSummary>>({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to fetch dashboard summary',
    }, { status: 500 });
  }
}
