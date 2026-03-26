import * as SQLite from 'expo-sqlite';

let databasePromise;

async function getDatabase() {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync('mercadinho_maria.db');
  }

  return databasePromise;
}

export async function initializeDatabase() {
  const db = await getDatabase();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      shelf TEXT,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_quantity INTEGER NOT NULL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      expiration_date TEXT,
      updated_at TEXT NOT NULL
    );
  `);

  try {
    await db.execAsync('ALTER TABLE products ADD COLUMN expiration_date TEXT;');
  } catch (error) {
    // Coluna já existe em bases antigas.
  }

  const result = await db.getFirstAsync('SELECT COUNT(*) as total FROM products');

  if (!result?.total) {
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO products (name, category, shelf, quantity, min_quantity, price, expiration_date, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?)` ,
      'Arroz 5kg', 'Mercearia', 'A1', 8, 4, 29.9, null, now,
      'Leite integral', 'Laticínios', 'B2', 6, 5, 6.49, null, now,
      'Biscoito recheado', 'Bomboniere', 'C3', 12, 5, 4.99, null, now
    );
  }
}

export async function getProducts() {
  const db = await getDatabase();

  return db.getAllAsync(
    `SELECT id, name, category, shelf, quantity, min_quantity as minQuantity, price, expiration_date as expirationDate, updated_at as updatedAt
     FROM products
     ORDER BY name COLLATE NOCASE ASC`
  );
}

export async function saveProduct(product) {
  const db = await getDatabase();
  const now = new Date().toISOString();

  if (product.id) {
    await db.runAsync(
      `UPDATE products
       SET name = ?, category = ?, shelf = ?, quantity = ?, min_quantity = ?, price = ?, expiration_date = ?, updated_at = ?
       WHERE id = ?`,
      product.name,
      product.category,
      product.shelf,
      product.quantity,
      product.minQuantity,
      product.price,
      product.expirationDate || null,
      now,
      product.id
    );

    return product.id;
  }

  const result = await db.runAsync(
    `INSERT INTO products (name, category, shelf, quantity, min_quantity, price, expiration_date, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    product.name,
    product.category,
    product.shelf,
    product.quantity,
    product.minQuantity,
    product.price,
    product.expirationDate || null,
    now
  );

  return result.lastInsertRowId;
}

export async function adjustProductQuantity(productId, delta) {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE products
     SET quantity = CASE WHEN quantity + ? < 0 THEN 0 ELSE quantity + ? END,
         updated_at = ?
     WHERE id = ?`,
    delta,
    delta,
    new Date().toISOString(),
    productId
  );
}

export async function deleteProduct(productId) {
  const db = await getDatabase();

  await db.runAsync('DELETE FROM products WHERE id = ?', productId);
}
