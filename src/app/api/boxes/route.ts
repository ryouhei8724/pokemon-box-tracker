import { NextRequest, NextResponse } from 'next/server';
import { getOwnedBoxes, addOwnedBox, getDb } from '@/lib/db';
import { ApiResponse, OwnedBoxWithDetails, AddBoxFormData } from '@/types';

// GET: 保有BOX一覧を取得
export async function GET() {
  try {
    const boxes = getOwnedBoxes() as OwnedBoxWithDetails[];
    return NextResponse.json<ApiResponse<OwnedBoxWithDetails[]>>({
      success: true,
      data: boxes,
    });
  } catch (error) {
    console.error('Error fetching owned boxes:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to fetch owned boxes',
    }, { status: 500 });
  }
}

// POST: 新しいBOXを追加
export async function POST(request: NextRequest) {
  try {
    const body: AddBoxFormData = await request.json();
    const { box_master_id, quantity, purchase_price, purchase_date, notes } = body;

    if (!box_master_id || !quantity || quantity < 1) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Invalid input: box_master_id and quantity are required',
      }, { status: 400 });
    }

    const id = addOwnedBox(
      box_master_id,
      quantity,
      purchase_price,
      purchase_date,
      notes
    );

    return NextResponse.json<ApiResponse<{ id: number | bigint }>>({
      success: true,
      data: { id },
    });
  } catch (error) {
    console.error('Error adding owned box:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to add owned box',
    }, { status: 500 });
  }
}
