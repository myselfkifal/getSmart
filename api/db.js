import pkg from 'pg';
const { Pool } = pkg;

// Use your Supabase/PostgreSQL connection string here
// format: postgres://user:password@host:port/database
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('⚠️ WARNING: DATABASE_URL not found. Cloud database is not connected.');
}

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false // Required for Supabase/Heroku/Render
  }
});

// Helper to mimic the simplified API
export const query = (text, params) => pool.query(text, params);
export const getOne = async (text, params) => {
  const { rows } = await pool.query(text, params);
  return rows[0];
};

// ── Create Tables (PostgreSQL Syntax) ──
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
    `);

    // Seed Data if empty
    const { rows } = await pool.query('SELECT COUNT(*) FROM products');
    if (parseInt(rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO products (name, category, price, old_price, discount, stock, sizes, description, image)
        VALUES 
        ('Classic White Tee', 'Men', 2499, 3200, '20%', 45, 'S,M,L,XL,XXL', 'Premium cotton classic fit white t-shirt.', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=400'),
        ('Cargo Pants', 'Men', 4199, 5500, '15%', 32, '28,30,32,34,36', 'Durable cargo pants with multiple pockets.', 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?q=80&w=400'),
        ('Summer Floral Dress', 'Women', 5499, 7500, '10%', 18, 'XS,S,M,L', 'Beautiful summer floral dress.', 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?q=80&w=400')
      `);
      console.log('✅ Seeded cloud products');
    }

    const { rows: adminRows } = await pool.query('SELECT COUNT(*) FROM admin_users');
    if (parseInt(adminRows[0].count) === 0) {
      await pool.query("INSERT INTO admin_users (username, password) VALUES ('admin', 'admin123')");
      console.log('✅ Seeded cloud admin');
    }

  } catch (err) {
    console.error('❌ Database Init Error:', err.message);
    if (err.message.includes('ENOTFOUND')) {
      console.error('💡 TIP: This is a DNS error. Try using the Supabase Pooled connection string (.pooler.supabase.com) instead of the Direct one.');
    }
  }
};

export default { pool, query, getOne, initDB };
