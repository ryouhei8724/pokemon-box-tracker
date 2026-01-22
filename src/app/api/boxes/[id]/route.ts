import { NextRequest, NextResponse } from 'next/server';
import { getOwnedBoxById, updateOwnedBox, deleteOwnedBox } from '@/lib/db';
import { ApiResponse, OwnedBoxWithDetails, EditBoxFormData } from '@/types';

// GET: 特定のBOXを取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const boxId = parseInt(id, 10);

    if (isNaN(boxId)) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Invalid box ID',
      }, { status: 400 });
    }

    const box = getOwnedBoxById(boxId) as OwnedBoxWithDetails | undefined;

    if (!box) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Box not found',
      }, { status: 404 });
    }

    return NextResponse.json<ApiResponse<OwnedBoxWithDetails>>({
      success: true,
      data: box,
    });
  } catch (error) {
    console.error('Error fetching box:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to fetch box',
    }, { status: 500 });
  }
}

// PUT: BOXを更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const boxId = parseInt(id, 10);

    if (isNaN(boxId)) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Invalid box ID',
      }, { status: 400 });
    }

    const body: EditBoxFormData = await request.json();
    const { quantity, purchase_price, purchase_date, notes } = body;

    if (!quantity || quantity < 1) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Invalid input: quantity must be at least 1',
      }, { status: 400 });
    }

    updateOwnedBox(boxId, quantity, purchase_price, purchase_date, notes);

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      success: true,
      data: { success: true },
    });
  } catch (error) {
    console.error('Error updating box:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to update box',
    }, { status: 500 });
  }
}

// DELETE: BOXを削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const boxId = parseInt(id, 10);

    if (isNaN(boxId)) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Invalid box ID',
      }, { status: 400 });
    }

    deleteOwnedBox(boxId);

    return NextResponse.json<ApiResponse<{ success: boolean }>>({
      success: true,
      data: { success: true },
    });
  } catch (error) {
    console.error('Error deleting box:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Failed to delete box',
    }, { status: 500 });
  }
}
