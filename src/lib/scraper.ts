import * as cheerio from 'cheerio';
import { ScrapedBoxData } from '@/types';

const ALTEMA_BOX_URL = 'https://altema.jp/pokemoncard/mikaihubox';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// レート制限用の遅延
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 価格文字列を数値に変換（例: "12,345円" → 12345）
function parsePrice(priceStr: string | null | undefined): number | null {
  if (!priceStr) return null;
  const cleaned = priceStr.replace(/[,円\s]/g, '');
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? null : num;
}

// AltemaからBOX価格データをスクレイピング
export async function scrapeAltemaBoxPrices(): Promise<ScrapedBoxData[]> {
  try {
    const response = await fetch(ALTEMA_BOX_URL, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'ja,en-US;q=0.7,en;q=0.3',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    const boxes: ScrapedBoxData[] = [];

    // Altemaのテーブル構造を解析
    // テーブル行を探す（複数のセレクタパターンを試行）
    const tableSelectors = [
      'table tbody tr',
      '.box_table tr',
      '.price_table tr',
      '[class*="table"] tr',
      'tr:has(td)',
    ];

    let rows: ReturnType<typeof $> | null = null;

    for (const selector of tableSelectors) {
      const found = $(selector);
      if (found.length > 0) {
        rows = found;
        break;
      }
    }

    // テーブル構造が見つからない場合は、divベースの構造を試行
    if (!rows || rows.length === 0) {
      // divベースのリスト構造を探す
      const divSelectors = [
        '.box_list_item',
        '.item_row',
        '[class*="list"] > div',
        'article',
      ];

      for (const selector of divSelectors) {
        const found = $(selector);
        if (found.length > 0) {
          found.each((_, element) => {
            const el = $(element);
            const name = el.find('a').first().text().trim() || el.find('[class*="name"]').text().trim();
            const imageUrl = el.find('img').first().attr('src') || null;

            // 価格を探す
            const priceTexts = el.find('[class*="price"], td').map((_, priceEl) => $(priceEl).text()).get();
            let shopPrice: number | null = null;
            let mercariPrice: number | null = null;

            priceTexts.forEach((text, idx) => {
              const price = parsePrice(text);
              if (price !== null) {
                if (idx === 0 || text.includes('買取')) {
                  shopPrice = price;
                } else {
                  mercariPrice = price;
                }
              }
            });

            if (name) {
              boxes.push({
                name,
                image_url: imageUrl,
                shop_price: shopPrice,
                mercari_price: mercariPrice,
                release_date: null,
              });
            }
          });
          break;
        }
      }
    } else {
      // テーブル構造をパース
      rows.each((_, row) => {
        const cells = $(row).find('td');
        if (cells.length >= 2) {
          const firstCell = cells.first();
          const name = firstCell.find('a').text().trim() || firstCell.text().trim();
          const imageUrl = firstCell.find('img').attr('src') || null;

          let shopPrice: number | null = null;
          let mercariPrice: number | null = null;

          // 価格セルを探す
          cells.each((idx, cell) => {
            if (idx === 0) return; // 名前セルはスキップ
            const text = $(cell).text();
            const price = parsePrice(text);
            if (price !== null) {
              if (shopPrice === null) {
                shopPrice = price;
              } else if (mercariPrice === null) {
                mercariPrice = price;
              }
            }
          });

          if (name && name !== 'ボックス名') { // ヘッダー行をスキップ
            boxes.push({
              name,
              image_url: imageUrl,
              shop_price: shopPrice,
              mercari_price: mercariPrice,
              release_date: null,
            });
          }
        }
      });
    }

    // 万が一データが取得できなかった場合、より汎用的なパターンを試行
    if (boxes.length === 0) {
      // ページ内の全リンクからBOX名を抽出
      $('a[href*="/pokemoncard/"]').each((_, link) => {
        const el = $(link);
        const href = el.attr('href') || '';
        const name = el.text().trim();

        // BOXと思われるリンクをフィルタリング
        if (name && name.length > 2 && !name.includes('当たり') && !name.includes('一覧')) {
          const parent = el.parent();
          const imgUrl = parent.find('img').attr('src') || el.find('img').attr('src') || null;

          // 近くの価格情報を探す
          const parentText = parent.parent().text();
          const priceMatch = parentText.match(/[\d,]+円/g);

          let shopPrice: number | null = null;
          let mercariPrice: number | null = null;

          if (priceMatch) {
            if (priceMatch[0]) shopPrice = parsePrice(priceMatch[0]);
            if (priceMatch[1]) mercariPrice = parsePrice(priceMatch[1]);
          }

          boxes.push({
            name,
            image_url: imgUrl,
            shop_price: shopPrice,
            mercari_price: mercariPrice,
            release_date: null,
          });
        }
      });
    }

    // 重複を除去
    const uniqueBoxes = boxes.reduce((acc, box) => {
      if (!acc.find(b => b.name === box.name)) {
        acc.push(box);
      }
      return acc;
    }, [] as ScrapedBoxData[]);

    return uniqueBoxes;
  } catch (error) {
    console.error('Scraping error:', error);
    throw error;
  }
}

// 個別BOXの価格を取得
export async function scrapeBoxPrice(boxName: string): Promise<ScrapedBoxData | null> {
  const allBoxes = await scrapeAltemaBoxPrices();
  return allBoxes.find(box => box.name.includes(boxName) || boxName.includes(box.name)) || null;
}

// スクレイピング間隔を空けるためのラッパー
let lastScrapeTime = 0;
const MIN_SCRAPE_INTERVAL = 5000; // 最小5秒間隔

export async function scrapeWithRateLimit(): Promise<ScrapedBoxData[]> {
  const now = Date.now();
  const elapsed = now - lastScrapeTime;

  if (elapsed < MIN_SCRAPE_INTERVAL) {
    await delay(MIN_SCRAPE_INTERVAL - elapsed);
  }

  lastScrapeTime = Date.now();
  return scrapeAltemaBoxPrices();
}
