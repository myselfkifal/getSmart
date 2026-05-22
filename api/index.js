import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './db.js';
import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = 'getsmart_premium_secret_key_2026';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Initialize DB (async with PostgreSQL)
db.initDB().catch(err => console.error('DB init failed:', err));

// Serve Static Files
const ROOT_DIR = path.resolve(__dirname, '..');
app.use(express.static(path.join(ROOT_DIR, 'dist')));
app.use('/admin', express.static(path.join(ROOT_DIR, 'admin')));
app.use('/uploads', express.static(path.join(ROOT_DIR, 'server', 'uploads')));

// ── PRODUCTS API ──
app.get('/api/products', async (req, res) => {
  const { category, search } = req.query;
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (category) { sql += ' AND category = ?'; params.push(category); }
  if (search) { sql += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY created_at DESC';
  try {
    const { rows } = await db.query(sql, params);
    res.json(rows);
  } catch (err) { 
    console.error('DB Error:', err.message);
    res.json([]);
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await db.getOne('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.json(product);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/products', async (req, res) => {
  const { name, category, price, old_price, discount, stock, sizes, description, image, video_url } = req.body;
  try {
    const { rows } = await db.query(
      'INSERT INTO products (name, category, price, old_price, discount, stock, sizes, description, image, video_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *',
      [name, category || 'Men', price, old_price || price * 1.2, discount || '', stock || 0, sizes || '', description || '', image || '', video_url || '']
    );
    res.status(201).json(rows[0]);
  } catch (err) { 
    console.error('DB Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  const { name, category, price, old_price, discount, stock, sizes, description, image, video_url } = req.body;
  try {
    await db.query(
      'UPDATE products SET name=?, category=?, price=?, old_price=?, discount=?, stock=?, sizes=?, description=?, image=?, video_url=? WHERE id=?',
      [name, category, price, old_price, discount, stock, sizes || '', description, image, video_url || '', req.params.id]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ORDERS API ──
app.get('/api/orders', async (req, res) => {
  const { email } = req.query;
  let sql = 'SELECT o.*, c.name as customer_name, c.email as customer_email FROM orders o LEFT JOIN customers c ON o.customer_id = c.id';
  const params = [];
  if (email) { sql += ' WHERE c.email = ?'; params.push(email); }
  sql += ' ORDER BY o.created_at DESC';
  try {
    const { rows: orders } = await db.query(sql, params);
    for (const order of orders) {
      const { rows: items } = await db.query('SELECT oi.*, p.name as product_name, p.image as product_image FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?', [order.id]);
      order.items = items;
    }
    res.json(orders);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/orders', async (req, res) => {
  const { customer, items, total, subtotal, shipping, payment_method } = req.body;
  try {
    let cust = await db.getOne('SELECT * FROM customers WHERE email = ?', [customer.email]);
    if (!cust) {
      const { rows } = await db.query('INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?) RETURNING id', [customer.name, customer.email, customer.phone || '', customer.address || '']);
      cust = { id: rows[0].id };
    }
    const customerId = cust?.id;
    const { rows: orderRows } = await db.query('INSERT INTO orders (customer_id, total, subtotal, shipping, status, payment_method) VALUES (?, ?, ?, ?, ?, ?) RETURNING id', [customerId, total, subtotal, shipping || 250, 'Processing', payment_method || 'Card']);
    const orderId = orderRows[0]?.id;

    for (const item of items) {
      await db.query('INSERT INTO order_items (order_id, product_id, quantity, size, price) VALUES (?, ?, ?, ?, ?) RETURNING id', [orderId, item.id || item.product_id, item.quantity || 1, item.selectedSize || item.size || '', item.price]);
      await db.query('UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?', [item.quantity || 1, item.id || item.product_id]);
    }
    res.status(201).json({ order_id: orderId, success: true });
  } catch (err) { 
    console.error('DB Order Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  const orderId = req.params.id;
  try {
    const order = await db.getOne('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    
    const prevStatus = order.status;
    
    // If status transitions to Cancelled (and wasn't already Cancelled)
    if (status === 'Cancelled' && prevStatus !== 'Cancelled') {
      const { rows: items } = await db.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
      for (const item of items) {
        await db.query('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity || 1, item.product_id]);
      }
    }
    // If status transitions FROM Cancelled to something else (un-cancelled)
    else if (status !== 'Cancelled' && prevStatus === 'Cancelled') {
      const { rows: items } = await db.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
      for (const item of items) {
        await db.query('UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?', [item.quantity || 1, item.product_id]);
      }
    }
    
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Cancel order — only allowed if still Processing
app.patch('/api/orders/:id/cancel', async (req, res) => {
  try {
    const order = await db.getOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.status !== 'Processing') return res.status(400).json({ error: 'Only Processing orders can be cancelled' });
    await db.query("UPDATE orders SET status = 'Cancelled' WHERE id = ?", [req.params.id]);
    
    // Restore stock
    const { rows: items } = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
    for (const item of items) {
      await db.query('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity || 1, item.product_id]);
    }
    
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── CUSTOMERS API ──
app.get('/api/customers', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT c.*, (SELECT COUNT(*) FROM orders WHERE customer_id = c.id) as total_orders, (SELECT COALESCE(SUM(total), 0) FROM orders WHERE customer_id = c.id) as total_spent FROM customers c ORDER BY c.created_at DESC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/dashboard', async (req, res) => {
  try {
    const stats = {};
    stats.total_sales = (await db.getOne("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE status != 'Cancelled'")).total;
    stats.total_orders = (await db.getOne("SELECT COUNT(*) as count FROM orders WHERE status != 'Cancelled'")).count;
    stats.total_customers = (await db.getOne('SELECT COUNT(*) as count FROM customers')).count;
    stats.total_products = (await db.getOne('SELECT COUNT(*) as count FROM products')).count;
    stats.pending_orders = (await db.getOne("SELECT COUNT(*) as count FROM orders WHERE status = 'Processing'")).count;
    stats.low_stock = (await db.getOne('SELECT COUNT(*) as count FROM products WHERE stock < 10')).count;
    stats.unread_messages = (await db.getOne("SELECT COUNT(*) as count FROM messages WHERE status = 'unread'")).count;
    
    stats.recent_orders = (await db.query('SELECT o.id, o.total, o.status, o.created_at, c.name as customer_name FROM orders o LEFT JOIN customers c ON o.customer_id = c.id ORDER BY o.created_at DESC LIMIT 5')).rows;
    stats.top_products = (await db.query("SELECT p.name, p.image, SUM(oi.quantity) as sold, SUM(oi.price * oi.quantity) as revenue FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN orders o ON oi.order_id = o.id WHERE o.status != 'Cancelled' GROUP BY p.id, p.name, p.image ORDER BY sold DESC LIMIT 5")).rows;
    stats.sales_by_day = (await db.query("SELECT TO_CHAR(o.created_at, 'DD Mon') as date, SUM(o.total) as total FROM orders o WHERE o.status != 'Cancelled' AND o.created_at >= NOW() - INTERVAL '30 days' GROUP BY date, o.created_at ORDER BY o.created_at ASC")).rows;
    stats.sales_by_category = (await db.query("SELECT p.category, SUM(oi.price * oi.quantity) as revenue FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN orders o ON oi.order_id = o.id WHERE o.status != 'Cancelled' GROUP BY p.category")).rows;
    
    res.json(stats);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── AUTH API ──
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  const normalizedEmail = email.toLowerCase();
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query('INSERT INTO customers (name, email, password_hash, phone, address) VALUES (?, ?, ?, ?, ?) RETURNING id', [name, normalizedEmail, hash, phone || '', address || '']);
    const user = { id: rows[0].id, name, email: normalizedEmail };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ user, token });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  try {
    const user = await db.getOne('SELECT * FROM customers WHERE email = ?', [normalizedEmail]);
    if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ user: { id: user.id, name: user.name, email: user.email }, token });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token' });
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await db.getOne('SELECT id, name, email, phone, address FROM customers WHERE id = ?', [decoded.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) { res.status(401).json({ error: 'Invalid token' }); }
});

// ── CHAT API ──
app.get('/api/chat/:email', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM chat_messages WHERE user_email = ? ORDER BY timestamp ASC', [req.params.email]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/chat', async (req, res) => {
  const { user_email, message, sender } = req.body;
  try {
    const { rows } = await db.query('INSERT INTO chat_messages (user_email, message, sender) VALUES (?, ?, ?) RETURNING id', [user_email, message, sender]);
    res.status(201).json({ id: rows[0].id, success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/admin/chat/sessions', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT user_email, MAX(timestamp) as last_message_at,
      (SELECT message FROM chat_messages WHERE user_email = cm.user_email ORDER BY timestamp DESC LIMIT 1) as last_message
      FROM chat_messages cm
      GROUP BY user_email
      ORDER BY last_message_at DESC
    `);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const admin = await db.getOne('SELECT * FROM admin_users WHERE username = ? AND password = ?', [username, password]);
    if (admin) {
      const token = jwt.sign({ id: admin.id, username: admin.username, role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
      res.json({ success: true, token });
    } else res.status(401).json({ error: 'Invalid' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── SETTINGS API ──
app.get('/api/settings', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM settings');
    const settings = {};
    rows.forEach(r => settings[r.key] = r.value);
    res.json(settings);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/settings', async (req, res) => {
  const settings = req.body; // { key: value }
  try {
    for (const [key, value] of Object.entries(settings)) {
      await db.query('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [key, String(value)]);
    }
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
export default app;
