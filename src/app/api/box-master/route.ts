import { NextRequest, NextResponse } from 'next/server';
import { getAllBoxMasters, searchBoxMasters } from '@/lib/db';
import { ApiResponse, BoxMaster } from '@/types';

// GET: BOXマスタ一覧または検索
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q');

    let boxes: BoxMaster[];

    if (query) {
      boxes = searchBoxMasters(query) as BoxMaster[];
    } else {
      boxes = getAllBoxMasters() as BoxMaster[];
    }

    return NextResponse.json<ApiResponse<BoxMaster[]>>({
      success: true,
      data: boxes,
    });
  } catch (error) {
    console.error('Error fetching box masters:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to fetch box masters',
    }, { status: 500 });
  }
}
