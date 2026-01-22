import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'pokemon-boxes.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    initializeDatabase(db);
  }
  return db;
}

function initializeDatabase(database: Database.Database) {
  // BOXマスタテーブル
  database.exec(`
    CREATE TABLE IF NOT EXISTS box_master (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      image_url TEXT,
      release_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 保有BOXテーブル
  database.exec(`
    CREATE TABLE IF NOT EXISTS owned_boxes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      box_master_id INTEGER NOT NULL REFERENCES box_master(id),
      quantity INTEGER DEFAULT 1,
      purchase_price INTEGER,
      purchase_date TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 価格履歴テーブル
  database.exec(`
    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      box_master_id INTEGER NOT NULL REFERENCES box_master(id),
      shop_price INTEGER,
      mercari_price INTEGER,
      fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // インデックス作成
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_owned_boxes_master_id ON owned_boxes(box_master_id);
    CREATE INDEX IF NOT EXISTS idx_price_history_master_id ON price_history(box_master_id);
    CREATE INDEX IF NOT EXISTS idx_price_history_fetched_at ON price_history(fetched_at);
  `);
}

// BOXマスタ関連
export function getAllBoxMasters() {
  const db = getDb();
  return db.prepare('SELECT * FROM box_master ORDER BY name').all();
}

export function getBoxMasterById(id: number) {
  const db = getDb();
  return db.prepare('SELECT * FROM box_master WHERE id = ?').get(id);
}

export function searchBoxMasters(query: string) {
  const db = getDb();
  return db.prepare('SELECT * FROM box_master WHERE name LIKE ? ORDER BY name LIMIT 20').all(`%${query}%`);
}

export function upsertBoxMaster(name: string, imageUrl: string | null, releaseDate: string | null) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO box_master (name, image_url, release_date)
    VALUES (?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      image_url = COALESCE(excluded.image_url, image_url),
      release_date = COALESCE(excluded.release_date, release_date)
    RETURNING id
  `);
  const result = stmt.get(name, imageUrl, releaseDate) as { id: number };
  return result.id;
}

// 保有BOX関連
export function getOwnedBoxes() {
  const db = getDb();
  return db.prepare(`
    SELECT
      ob.*,
      bm.name as box_name,
      bm.image_url,
      (SELECT shop_price FROM price_history WHERE box_master_id = ob.box_master_id ORDER BY fetched_at DESC LIMIT 1) as current_shop_price,
      (SELECT mercari_price FROM price_history WHERE box_master_id = ob.box_master_id ORDER BY fetched_at DESC LIMIT 1) as current_mercari_price
    FROM owned_boxes ob
    JOIN box_master bm ON ob.box_master_id = bm.id
    ORDER BY ob.created_at DESC
  `).all();
}

export function getOwnedBoxById(id: number) {
  const db = getDb();
  return db.prepare(`
    SELECT
      ob.*,
      bm.name as box_name,
      bm.image_url,
      (SELECT shop_price FROM price_history WHERE box_master_id = ob.box_master_id ORDER BY fetched_at DESC LIMIT 1) as current_shop_price,
      (SELECT mercari_price FROM price_history WHERE box_master_id = ob.box_master_id ORDER BY fetched_at DESC LIMIT 1) as current_mercari_price
    FROM owned_boxes ob
    JOIN box_master bm ON ob.box_master_id = bm.id
    WHERE ob.id = ?
  `).get(id);
}

export function addOwnedBox(
  boxMasterId: number,
  quantity: number,
  purchasePrice: number | null,
  purchaseDate: string | null,
  notes: string | null
) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO owned_boxes (box_master_id, quantity, purchase_price, purchase_date, notes)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(boxMasterId, quantity, purchasePrice, purchaseDate, notes);
  return result.lastInsertRowid;
}

export function updateOwnedBox(
  id: number,
  quantity: number,
  purchasePrice: number | null,
  purchaseDate: string | null,
  notes: string | null
) {
  const db = getDb();
  const stmt = db.prepare(`
    UPDATE owned_boxes
    SET quantity = ?, purchase_price = ?, purchase_date = ?, notes = ?
    WHERE id = ?
  `);
  return stmt.run(quantity, purchasePrice, purchaseDate, notes, id);
}

export function deleteOwnedBox(id: number) {
  const db = getDb();
  const stmt = db.prepare('DELETE FROM owned_boxes WHERE id = ?');
  return stmt.run(id);
}

// 価格履歴関連
export function addPriceHistory(boxMasterId: number, shopPrice: number | null, mercariPrice: number | null) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO price_history (box_master_id, shop_price, mercari_price)
    VALUES (?, ?, ?)
  `);
  return stmt.run(boxMasterId, shopPrice, mercariPrice);
}

export function getPriceHistory(boxMasterId: number, days: number = 30) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM price_history
    WHERE box_master_id = ?
    AND fetched_at >= datetime('now', '-' || ? || ' days')
    ORDER BY fetched_at ASC
  `).all(boxMasterId, days);
}

export function getLatestPrice(boxMasterId: number) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM price_history
    WHERE box_master_id = ?
    ORDER BY fetched_at DESC
    LIMIT 1
  `).get(boxMasterId);
}

// ダッシュボード用集計
export function getDashboardSummary() {
  const db = getDb();
  const result = db.prepare(`
    SELECT
      COALESCE(SUM(ob.purchase_price * ob.quantity), 0) as total_purchase_price,
      COALESCE(SUM(
        COALESCE(
          (SELECT shop_price FROM price_history WHERE box_master_id = ob.box_master_id ORDER BY fetched_at DESC LIMIT 1),
          0
        ) * ob.quantity
      ), 0) as total_current_value,
      COUNT(DISTINCT ob.id) as box_count,
      COALESCE(SUM(ob.quantity), 0) as total_quantity
    FROM owned_boxes ob
  `).get() as {
    total_purchase_price: number;
    total_current_value: number;
    box_count: number;
    total_quantity: number;
  };

  return {
    totalPurchasePrice: result.total_purchase_price,
    totalCurrentValue: result.total_current_value,
    totalProfit: result.total_current_value - result.total_purchase_price,
    profitPercentage: result.total_purchase_price > 0
      ? ((result.total_current_value - result.total_purchase_price) / result.total_purchase_price) * 100
      : 0,
    boxCount: result.box_count,
    totalQuantity: result.total_quantity,
  };
}
