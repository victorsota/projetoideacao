const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

let db;

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 840,
    minWidth: 980,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(error) {
      if (error) {
        reject(error);
        return;
      }

      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(rows);
    });
  });
}

async function initializeDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'mercadinho_maria_desktop.db');

  db = new sqlite3.Database(dbPath);

  await run(
    `CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      shelf TEXT,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_quantity INTEGER NOT NULL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`
  );

  const row = await get('SELECT COUNT(*) as total FROM products');

  if (!row?.total) {
    const now = new Date().toISOString();

    await run(
      `INSERT INTO products (name, category, shelf, quantity, min_quantity, price, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?)` ,
      [
        'Arroz 5kg', 'Mercearia', 'A1', 8, 4, 29.9, now,
        'Leite integral', 'Laticínios', 'B2', 6, 5, 6.49, now,
        'Biscoito recheado', 'Bomboniere', 'C3', 12, 5, 4.99, now
      ]
    );
  }
}

function setupIpcHandlers() {
  ipcMain.handle('inventory:get-products', async () => {
    return all(
      `SELECT id, name, category, shelf, quantity,
              min_quantity as minQuantity,
              price,
              updated_at as updatedAt
       FROM products
       ORDER BY name COLLATE NOCASE ASC`
    );
  });

  ipcMain.handle('inventory:save-product', async (_, product) => {
    const now = new Date().toISOString();

    if (product.id) {
      await run(
        `UPDATE products
         SET name = ?, category = ?, shelf = ?, quantity = ?, min_quantity = ?, price = ?, updated_at = ?
         WHERE id = ?`,
        [
          product.name,
          product.category,
          product.shelf,
          product.quantity,
          product.minQuantity,
          product.price,
          now,
          product.id
        ]
      );

      return product.id;
    }

    const result = await run(
      `INSERT INTO products (name, category, shelf, quantity, min_quantity, price, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        product.name,
        product.category,
        product.shelf,
        product.quantity,
        product.minQuantity,
        product.price,
        now
      ]
    );

    return result.lastID;
  });

  ipcMain.handle('inventory:adjust-quantity', async (_, productId, delta) => {
    await run(
      `UPDATE products
       SET quantity = CASE WHEN quantity + ? < 0 THEN 0 ELSE quantity + ? END,
           updated_at = ?
       WHERE id = ?`,
      [delta, delta, new Date().toISOString(), productId]
    );
  });

  ipcMain.handle('inventory:delete-product', async (_, productId) => {
    await run('DELETE FROM products WHERE id = ?', [productId]);
  });
}

app.whenReady().then(async () => {
  await initializeDatabase();
  setupIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
