import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve admin panel as completely separate static site
app.use('/admin', express.static(path.join(__dirname, '..', 'admin')));

// ════════════════════════════════════════════
// ──── PRODUCTS API ────
// ════════════════════════════════════════════
app.get('/api/products', (req, res) => {
  const { category, search, minPrice, maxPrice } = req.query;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (category) { query += ' AND category = ?'; params.push(category); }
  if (search) { query += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  if (minPrice) { query += ' AND price >= ?'; params.push(Number(minPrice)); }
  if (maxPrice) { query += ' AND price <= ?'; params.push(Number(maxPrice)); }

  query += ' ORDER BY created_at DESC';
  const products = db.prepare(query).all(...params);
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

app.post('/api/products', (req, res) => {
  const { name, category, price, old_price, discount, stock, sizes, description, image } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });

  const result = db.prepare(`
    INSERT INTO products (name, category, price, old_price, discount, stock, sizes, description, image) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, category || 'Men', price, old_price || price * 1.2, discount || '', stock || 0, sizes || '', description || '', image || '');

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(product);
});

app.put('/api/products/:id', (req, res) => {
  const { name, category, price, old_price, discount, stock, sizes, description, image } = req.body;
  db.prepare(`
    UPDATE products SET name=?, category=?, price=?, old_price=?, discount=?, stock=?, sizes=?, description=?, image=?
    WHERE id=?
  `).run(name, category, price, old_price, discount, stock, sizes || '', description, image, req.params.id);

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json(product);
});

app.delete('/api/products/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ════════════════════════════════════════════
// ──── ORDERS API ────
// ════════════════════════════════════════════
app.get('/api/orders', (req, res) => {
  const { email } = req.query;
  let query = `
    SELECT o.*, c.name as customer_name, c.email as customer_email, c.phone as customer_phone
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
  `;
  const params = [];

  if (email) {
    query += ' WHERE c.email = ?';
    params.push(email);
  }

  query += ' ORDER BY o.created_at DESC';
  
  const orders = db.prepare(query).all(...params);

  for (const order of orders) {
    order.items = db.prepare(`
      SELECT oi.*, p.name as product_name, p.image as product_image 
      FROM order_items oi 
      LEFT JOIN products p ON oi.product_id = p.id 
      WHERE oi.order_id = ?
    `).all(order.id);
  }
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const { customer, items, total, subtotal, shipping, payment_method } = req.body;

  const tx = db.transaction(() => {
    // Find or create customer
    let cust = db.prepare('SELECT * FROM customers WHERE email = ?').get(customer.email);
    if (!cust) {
      const r = db.prepare('INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?)')
        .run(customer.name, customer.email, customer.phone || '', customer.address || '');
      cust = { id: r.lastInsertRowid };
    }

    // Create order
    const orderResult = db.prepare(`
      INSERT INTO orders (customer_id, total, subtotal, shipping, status, payment_method)
      VALUES (?, ?, ?, ?, 'Processing', ?)
    `).run(cust.id, total, subtotal, shipping || 250, payment_method || 'Card');

    const orderId = orderResult.lastInsertRowid;

    // Insert items & deduct stock
    const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, size, price) VALUES (?, ?, ?, ?, ?)');
    const deductStock = db.prepare('UPDATE products SET stock = MAX(stock - ?, 0) WHERE id = ?');

    for (const item of items) {
      insertItem.run(orderId, item.product_id || item.id, item.quantity || 1, item.selectedSize || item.size || '', item.price);
      deductStock.run(item.quantity || 1, item.product_id || item.id);
    }

    return orderId;
  });

  try {
    const orderId = tx();
    res.status(201).json({ order_id: orderId, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// ════════════════════════════════════════════
// ──── CUSTOMERS API ────
// ════════════════════════════════════════════
app.get('/api/customers', (req, res) => {
  const customers = db.prepare(`
    SELECT c.*, 
      (SELECT COUNT(*) FROM orders WHERE customer_id = c.id) as total_orders,
      (SELECT COALESCE(SUM(total), 0) FROM orders WHERE customer_id = c.id) as total_spent
    FROM customers c ORDER BY c.created_at DESC
  `).all();
  res.json(customers);
});

// ════════════════════════════════════════════
// ──── MESSAGES API ────
// ════════════════════════════════════════════
app.get('/api/messages', (req, res) => {
  const messages = db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all();
  res.json(messages);
});

app.post('/api/messages', (req, res) => {
  const { customer_name, email, subject, body } = req.body;
  const r = db.prepare('INSERT INTO messages (customer_name, email, subject, body) VALUES (?, ?, ?, ?)')
    .run(customer_name, email, subject, body);
  res.status(201).json({ id: r.lastInsertRowid });
});

app.put('/api/messages/:id/read', (req, res) => {
  db.prepare("UPDATE messages SET status = 'read' WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// ════════════════════════════════════════════
// ──── DASHBOARD / ANALYTICS API ────
// ════════════════════════════════════════════
app.get('/api/dashboard', (req, res) => {
  const totalSales = db.prepare('SELECT COALESCE(SUM(total), 0) as total FROM orders').get();
  const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get();
  const totalCustomers = db.prepare('SELECT COUNT(*) as count FROM customers').get();
  const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
  const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'Processing'").get();
  const lowStock = db.prepare('SELECT COUNT(*) as count FROM products WHERE stock < 10').get();
  const unreadMessages = db.prepare("SELECT COUNT(*) as count FROM messages WHERE status = 'unread'").get();

  const recentOrders = db.prepare(`
    SELECT o.id, o.total, o.status, o.created_at, c.name as customer_name
    FROM orders o LEFT JOIN customers c ON o.customer_id = c.id
    ORDER BY o.created_at DESC LIMIT 5
  `).all();

  const topProducts = db.prepare(`
    SELECT p.name, p.image, SUM(oi.quantity) as sold, SUM(oi.price * oi.quantity) as revenue
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    GROUP BY p.id ORDER BY sold DESC LIMIT 5
  `).all();

  res.json({
    total_sales: totalSales.total,
    total_orders: totalOrders.count,
    total_customers: totalCustomers.count,
    total_products: totalProducts.count,
    pending_orders: pendingOrders.count,
    low_stock: lowStock.count,
    unread_messages: unreadMessages.count,
    recent_orders: recentOrders,
    top_products: topProducts
  });
});

// ════════════════════════════════════════════
// ──── CHAT API ────
// ════════════════════════════════════════════
app.get('/api/chat/:email', (req, res) => {
  const messages = db.prepare('SELECT * FROM chat_messages WHERE user_email = ? ORDER BY timestamp ASC').all(req.params.email);
  res.json(messages);
});

app.post('/api/chat', (req, res) => {
  const { user_email, message, sender } = req.body;
  if (!user_email || !message || !sender) return res.status(400).json({ error: 'Missing fields' });

  const result = db.prepare('INSERT INTO chat_messages (user_email, message, sender) VALUES (?, ?, ?)')
    .run(user_email, message, sender);
  
  res.status(201).json({ id: result.lastInsertRowid, success: true });
});

app.get('/api/admin/chat/sessions', (req, res) => {
  const sessions = db.prepare(`
    SELECT user_email, MAX(timestamp) as last_message_at,
    (SELECT message FROM chat_messages WHERE user_email = cm.user_email ORDER BY timestamp DESC LIMIT 1) as last_message
    FROM chat_messages cm
    GROUP BY user_email
    ORDER BY last_message_at DESC
  `).all();
  res.json(sessions);
});

// ════════════════════════════════════════════
// ──── ADMIN AUTH (simple) ────
// ════════════════════════════════════════════
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const admin = db.prepare('SELECT * FROM admin_users WHERE username = ? AND password = ?').get(username, password);
  if (admin) {
    res.json({ success: true, token: 'gs-admin-' + Date.now() });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

// ════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`\n🚀 GetSmart API Server running at http://localhost:${PORT}`);
  console.log(`📊 Admin ERP Panel:  http://localhost:${PORT}/admin`);
  console.log(`🛍️  Store API:        http://localhost:${PORT}/api/products\n`);
});
