import { NextRequest, NextResponse } from 'next/server';
import { scrapeWithRateLimit } from '@/lib/scraper';
import { upsertBoxMaster, addPriceHistory, getAllBoxMasters } from '@/lib/db';
import { ApiResponse, ScrapedBoxData, BoxMaster } from '@/types';

// POST: Altemaからデータをスクレイピングして更新
export async function POST() {
  try {
    const scrapedData = await scrapeWithRateLimit();

    if (scrapedData.length === 0) {
      return NextResponse.json<ApiResponse<{ message: string; count: number }>>({
        success: true,
        data: {
          message: 'No data scraped. The page structure might have changed.',
          count: 0,
        },
      });
    }

    let updatedCount = 0;

    for (const box of scrapedData) {
      // BOXマスタを更新または追加
      const boxMasterId = upsertBoxMaster(box.name, box.image_url, box.release_date);

      // 価格履歴を追加
      if (box.shop_price !== null || box.mercari_price !== null) {
        addPriceHistory(boxMasterId, box.shop_price, box.mercari_price);
        updatedCount++;
      }
    }

    return NextResponse.json<ApiResponse<{ message: string; count: number; scraped: number }>>({
      success: true,
      data: {
        message: `Successfully updated ${updatedCount} boxes`,
        count: updatedCount,
        scraped: scrapedData.length,
      },
    });
  } catch (error) {
    console.error('Error scraping data:', error);
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to scrape data',
    }, { status: 500 });
  }
}

// GET: 現在のBOXマスタ一覧を取得（スクレイピングなし）
export async function GET() {
  try {
    const boxes = getAllBoxMasters() as BoxMaster[];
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
