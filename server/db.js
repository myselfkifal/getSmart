import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'getsmart.db');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Create Tables ──
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Men',
    price REAL NOT NULL,
    old_price REAL,
    discount TEXT,
    stock INTEGER NOT NULL DEFAULT 0,
    sizes TEXT DEFAULT '',
    description TEXT,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    total REAL NOT NULL,
    subtotal REAL,
    shipping REAL DEFAULT 250,
    status TEXT DEFAULT 'Processing',
    payment_method TEXT DEFAULT 'Card',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER DEFAULT 1,
    size TEXT,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    email TEXT,
    subject TEXT NOT NULL,
    body TEXT,
    status TEXT DEFAULT 'unread',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email TEXT NOT NULL,
    message TEXT NOT NULL,
    sender TEXT NOT NULL, -- 'customer' or 'admin'
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  );
`);

// ── Schema Migrations (Safety) ──
try { db.exec("ALTER TABLE customers ADD COLUMN password_hash TEXT;"); } catch(e) {}
try { db.exec("ALTER TABLE products ADD COLUMN video_url TEXT;"); } catch(e) {}

// ── Seed Data ──
const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get();
if (productCount.count === 0) {
  const insert = db.prepare(`
    INSERT INTO products (name, category, price, old_price, discount, stock, sizes, description, image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    ['Classic White Tee', 'Men', 2499, 3200, '20%', 45, 'S,M,L,XL,XXL', 'Premium cotton classic fit white t-shirt. Breathable and comfortable for everyday wear.', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=400'],
    ['Cargo Pants', 'Men', 4199, 5500, '15%', 32, '28,30,32,34,36', 'Durable cargo pants with multiple pockets. Perfect for outdoor adventures.', 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?q=80&w=400'],
    ['Summer Floral Dress', 'Women', 5499, 7500, '10%', 18, 'XS,S,M,L', 'Beautiful summer floral dress with elegant draping. Ideal for parties and events.', 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?q=80&w=400'],
    ['Silk Blouse', 'Women', 3299, 4500, '25%', 25, 'S,M,L', 'Luxurious silk blouse with a modern cut. Office to evening versatility.', 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?q=80&w=400'],
    ['Cotton Hoodie', 'Kids', 1999, 2999, '30%', 60, '4-5Y,6-7Y,8-9Y,10-11Y', 'Cozy cotton hoodie for kids. Soft, warm and machine washable.', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=400'],
    ['Denim Overalls', 'Kids', 2799, 3500, '5%', 40, '3-4Y,5-6Y,7-8Y', 'Adorable denim overalls for active kids. Durable and stylish.', 'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=400'],
    ['Tech Jacket', 'Men', 8999, 12000, '20%', 12, 'M,L,XL,XXL', 'Waterproof tech jacket with thermal lining. Built for harsh weather.', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=400'],
    ['Knit Sweater', 'Men', 3299, 4500, '12%', 28, 'S,M,L,XL', 'Hand-knit premium wool sweater. Perfect for winter layering.', 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=400'],
  ];

  const insertMany = db.transaction((items) => {
    for (const item of items) insert.run(...item);
  });
  insertMany(products);
  console.log('✅ Seeded 8 products');
}

// Seed admin user
const adminCount = db.prepare('SELECT COUNT(*) as count FROM admin_users').get();
if (adminCount.count === 0) {
  db.prepare('INSERT INTO admin_users (username, password) VALUES (?, ?)').run('admin', 'admin123');
  console.log('✅ Seeded admin user (admin/admin123)');
}

// Seed sample customers & orders if empty
const custCount = db.prepare('SELECT COUNT(*) as count FROM customers').get();
if (custCount.count === 0) {
  const insertCust = db.prepare('INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?)');
  const insertOrder = db.prepare('INSERT INTO orders (customer_id, total, subtotal, shipping, status) VALUES (?, ?, ?, ?, ?)');
  const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, size, price) VALUES (?, ?, ?, ?, ?)');

  const seedTx = db.transaction(() => {
    insertCust.run('Ahmed Raza', 'ahmed@email.com', '+92 300 1234567', '123 Main St, Karachi');
    insertCust.run('Sana Khan', 'sana@email.com', '+92 321 9876543', '45 Park Ave, Lahore');
    insertCust.run('Zain Bashir', 'zain@email.com', '+92 333 5556666', '78 Garden Rd, Islamabad');

    insertOrder.run(1, 6948, 6698, 250, 'Delivered');
    insertOrder.run(2, 5749, 5499, 250, 'Processing');
    insertOrder.run(3, 4448, 4199, 250, 'Shipped');
    insertOrder.run(1, 2249, 1999, 250, 'Processing');

    insertItem.run(1, 1, 1, 'M', 2499);
    insertItem.run(1, 2, 1, 'L', 4199);
    insertItem.run(2, 3, 1, 'S', 5499);
    insertItem.run(3, 2, 1, 'XL', 4199);
    insertItem.run(4, 5, 1, 'M', 1999);
  });
  seedTx();

  // Seed messages
  const insertMsg = db.prepare('INSERT INTO messages (customer_name, email, subject, body, status) VALUES (?, ?, ?, ?, ?)');
  insertMsg.run('Ahmed Raza', 'ahmed@email.com', 'Order Delay', 'My order #GS-001 has not arrived yet. It has been 5 days.', 'unread');
  insertMsg.run('Sana Khan', 'sana@email.com', 'Return Request', 'I would like to return the Summer Floral Dress. Size does not fit.', 'unread');
  insertMsg.run('Zain Bashir', 'zain@email.com', 'Product Question', 'Is the Cargo Pants available in dark grey color?', 'read');

  console.log('✅ Seeded customers, orders & messages');
}

export default db;
