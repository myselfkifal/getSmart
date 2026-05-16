import pkg from 'pg';
const { Pool } = pkg;

// Use DATABASE_URL env var on Vercel, fallback for local dev
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// Initialize Tables (PostgreSQL syntax)
export const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'Men',
        price REAL NOT NULL,
        old_price REAL,
        discount TEXT,
        stock INTEGER NOT NULL DEFAULT 0,
        sizes TEXT DEFAULT '',
        description TEXT,
        image TEXT,
        video_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS customers (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT,
        phone TEXT,
        address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        customer_id INTEGER REFERENCES customers(id),
        total REAL NOT NULL,
        subtotal REAL,
        shipping REAL DEFAULT 250,
        status TEXT DEFAULT 'Processing',
        payment_method TEXT DEFAULT 'Card',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id),
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER DEFAULT 1,
        size TEXT,
        price REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        customer_name TEXT NOT NULL,
        email TEXT,
        subject TEXT NOT NULL,
        body TEXT,
        status TEXT DEFAULT 'unread',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS chat_messages (
        id SERIAL PRIMARY KEY,
        user_email TEXT NOT NULL,
        message TEXT NOT NULL,
        sender TEXT NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS admin_users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    // Ensure admin credentials match user's request
    const adminRes = await pool.query('SELECT COUNT(*) as count FROM admin_users');
    if (parseInt(adminRes.rows[0].count) === 0) {
      await pool.query("INSERT INTO admin_users (username, password) VALUES ('admin!101', 'KifaL@()') ON CONFLICT DO NOTHING");
      console.log('✅ Seeded admin user');
    } else {
      // Force update to requested credentials
      await pool.query("UPDATE admin_users SET username = $1, password = $2 WHERE id = (SELECT id FROM admin_users ORDER BY id ASC LIMIT 1)", ['admin!101', 'KifaL@()']);
    }

    // Seed products if empty
    const productRes = await pool.query('SELECT COUNT(*) as count FROM products');
    if (parseInt(productRes.rows[0].count) === 0) {
      const insertProduct = `INSERT INTO products (name, category, price, old_price, discount, stock, sizes, description, image) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`;
      await pool.query(insertProduct, ['Classic White Tee', 'Men', 2499, 3200, '20%', 45, 'S,M,L,XL,XXL', 'Premium cotton classic fit white t-shirt.', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=400']);
      await pool.query(insertProduct, ['Cargo Pants', 'Men', 4199, 5500, '15%', 32, '28,30,32,34,36', 'Durable cargo pants with multiple pockets.', 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?q=80&w=400']);
      await pool.query(insertProduct, ['Summer Floral Dress', 'Women', 5499, 7500, '10%', 18, 'XS,S,M,L', 'Beautiful summer floral dress.', 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?q=80&w=400']);
      await pool.query(insertProduct, ['Silk Blouse', 'Women', 3299, 4500, '25%', 22, 'XS,S,M,L', 'Elegant silk blouse for any occasion.', 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?q=80&w=400']);
      await pool.query(insertProduct, ['Cotton Hoodie', 'Kids', 1999, 2999, '30%', 40, 'XS,S,M,L', 'Comfortable cotton hoodie for kids.', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=400']);
      await pool.query(insertProduct, ['Tech Jacket', 'Men', 8999, 12000, '20%', 15, 'S,M,L,XL', 'Premium tech jacket with water resistance.', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=400']);
      console.log('✅ Seeded products');
    }

    // Seed settings if empty
    const settingsRes = await pool.query('SELECT COUNT(*) as count FROM settings');
    if (parseInt(settingsRes.rows[0].count) === 0) {
      await pool.query("INSERT INTO settings (key, value) VALUES ('promo_text', '🎉 FREE SHIPPING ON ALL ORDERS OVER RS. 5,000')");
      await pool.query("INSERT INTO settings (key, value) VALUES ('flash_sale_end', '2026-12-31T23:59:59')");
      await pool.query("INSERT INTO settings (key, value) VALUES ('is_maintenance', 'false')");
      console.log('✅ Seeded site settings');
    }

    console.log('✅ Database initialized');
  } catch (err) {
    console.error('❌ DB Init Error:', err.message);
  }
};

// Query helpers (pg-compatible, async)
export const query = async (text, params = []) => {
  const client = await pool.connect();
  try {
    // Convert SQLite '?' to Postgres '$1, $2...'
    let index = 1;
    const pgText = text.replace(/\?/g, () => `$${index++}`);
    const result = await client.query(pgText, params);
    return { rows: result.rows, rowCount: result.rowCount };
  } finally {
    client.release();
  }
};

export const getOne = async (text, params = []) => {
  const result = await query(text, params);
  return result.rows[0] || null;
};

export default { query, getOne, initDB };
