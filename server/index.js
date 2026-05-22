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

// Initialize Cloud DB
db.initDB();

// Serve Static Files
const ROOT_DIR = path.resolve(__dirname, '..');
app.use(express.static(path.join(ROOT_DIR, 'dist')));
app.use('/admin', express.static(path.join(ROOT_DIR, 'admin')));
app.use('/uploads', express.static(path.join(ROOT_DIR, 'server', 'uploads')));

// Email Config
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: process.env.SMTP_PORT || 587,
  auth: {
    user: process.env.SMTP_USER || 'mock_user',
    pass: process.env.SMTP_PASS || 'mock_pass'
  }
});

const sendOrderEmail = async (orderData) => {
  const { customer, items, total, order_id } = orderData;
  const itemsHtml = items.map(item => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.name} (${item.selectedSize})</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${item.quantity} x Rs. ${item.price}</td>
    </tr>
  `).join('');
  const html = `<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
      <h1 style="color: #007AFF; text-align: center;">Order Confirmed!</h1>
      <p>Hi ${customer.name},</p>
      <p>Your order <strong>#GS-${order_id}</strong> has been received.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead><tr style="background: #f8f8f8;"><th style="padding: 10px; text-align: left;">Item</th><th style="padding: 10px; text-align: right;">Price</th></tr></thead>
        <tbody>${itemsHtml}</tbody>
        <tfoot><tr><td style="padding: 10px; font-weight: bold;">Total</td><td style="padding: 10px; font-weight: bold; text-align: right;">Rs. ${total}</td></tr></tfoot>
      </table>
      <p style="text-align: center; color: #888;">GetSmart Store</p>
    </div>`;
  try {
    console.log(`📧 Email to ${customer.email}...`);
  } catch (err) { console.error(err); }
};

// ── PRODUCTS API ──
app.get('/api/products', async (req, res) => {
  const { category, search } = req.query;
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (category) { sql += ' AND category = $' + (params.length + 1); params.push(category); }
  if (search) { sql += ' AND (name ILIKE $' + (params.length + 1) + ' OR description ILIKE $' + (params.length + 2) + ')'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY created_at DESC';
  try {
    const { rows } = await db.query(sql, params);
    res.json(rows);
  } catch (err) { 
    console.error('DB Error, using mock products');
    res.json([]); // Return empty list instead of error
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await db.getOne('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.json(product);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/products', async (req, res) => {
  const { name, category, price, old_price, discount, stock, sizes, description, image, video_url } = req.body;
  try {
    const { rows } = await db.query(
      'INSERT INTO products (name, category, price, old_price, discount, stock, sizes, description, image, video_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *',
      [name, category || 'Men', price, old_price || price * 1.2, discount || '', stock || 0, sizes || '', description || '', image || '', video_url || '']
    );
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/products/:id', async (req, res) => {
  const { name, category, price, old_price, discount, stock, sizes, description, image, video_url } = req.body;
  try {
    const { rows } = await db.query(
      'UPDATE products SET name=$1, category=$2, price=$3, old_price=$4, discount=$5, stock=$6, sizes=$7, description=$8, image=$9, video_url=$10 WHERE id=$11 RETURNING *',
      [name, category, price, old_price, discount, stock, sizes || '', description, image, video_url || '', req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ORDERS API ──
app.get('/api/orders', async (req, res) => {
  const { email } = req.query;
  let sql = 'SELECT o.*, c.name as customer_name, c.email as customer_email FROM orders o LEFT JOIN customers c ON o.customer_id = c.id';
  const params = [];
  if (email) { sql += ' WHERE c.email = $1'; params.push(email); }
  sql += ' ORDER BY o.created_at DESC';
  try {
    const { rows: orders } = await db.query(sql, params);
    for (const order of orders) {
      const { rows: items } = await db.query('SELECT oi.*, p.name as product_name, p.image as product_image FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1', [order.id]);
      order.items = items;
    }
    res.json(orders);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/orders', async (req, res) => {
  const { customer, items, total, subtotal, shipping, payment_method } = req.body;
  try {
    let cust = await db.getOne('SELECT * FROM customers WHERE email = $1', [customer.email]);
    if (!cust) {
      const { rows } = await db.query('INSERT INTO customers (name, email, phone, address) VALUES ($1, $2, $3, $4) RETURNING id', [customer.name, customer.email, customer.phone || '', customer.address || '']);
      cust = rows[0];
    }
    const { rows: orderRows } = await db.query('INSERT INTO orders (customer_id, total, subtotal, shipping, status, payment_method) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [cust.id, total, subtotal, shipping || 250, 'Processing', payment_method || 'Card']);
    const orderId = orderRows[0].id;
    for (const item of items) {
      await db.query('INSERT INTO order_items (order_id, product_id, quantity, size, price) VALUES ($1, $2, $3, $4, $5)', [orderId, item.product_id || item.id, item.quantity || 1, item.selectedSize || item.size || '', item.price]);
      await db.query('UPDATE products SET stock = GREATEST(stock - $1, 0) WHERE id = $2', [item.quantity || 1, item.product_id || item.id]);
    }
    sendOrderEmail({ customer, items, total, order_id: orderId });
    res.status(201).json({ order_id: orderId, success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Cancel order — only allowed if still Processing
app.patch('/api/orders/:id/cancel', async (req, res) => {
  try {
    const order = await db.getOne('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.status !== 'Processing') return res.status(400).json({ error: 'Only Processing orders can be cancelled' });
    await db.query("UPDATE orders SET status = 'Cancelled' WHERE id = $1", [req.params.id]);
    
    // Restore stock
    const { rows: items } = await db.query('SELECT * FROM order_items WHERE order_id = $1', [req.params.id]);
    for (const item of items) {
      await db.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [item.quantity || 1, item.product_id]);
    }
    
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  const orderId = req.params.id;
  try {
    const order = await db.getOne('SELECT * FROM orders WHERE id = $1', [orderId]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    
    const prevStatus = order.status;
    
    // If status transitions to Cancelled (and wasn't already Cancelled)
    if (status === 'Cancelled' && prevStatus !== 'Cancelled') {
      const { rows: items } = await db.query('SELECT * FROM order_items WHERE order_id = $1', [orderId]);
      for (const item of items) {
        await db.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [item.quantity || 1, item.product_id]);
      }
    }
    // If status transitions FROM Cancelled to something else (un-cancelled)
    else if (status !== 'Cancelled' && prevStatus === 'Cancelled') {
      const { rows: items } = await db.query('SELECT * FROM order_items WHERE order_id = $1', [orderId]);
      for (const item of items) {
        await db.query('UPDATE products SET stock = GREATEST(stock - $1, 0) WHERE id = $2', [item.quantity || 1, item.product_id]);
      }
    }
    
    await db.query('UPDATE orders SET status = $1 WHERE id = $2', [status, orderId]);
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

// ── DASHBOARD API ──
app.get('/api/dashboard', async (req, res) => {
  try {
    const stats = {};
    stats.total_sales = (await db.getOne("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE status != 'Cancelled'")).total;
    stats.total_orders = (await db.getOne("SELECT COUNT(*) as count FROM orders WHERE status != 'Cancelled'")).count;
    stats.total_customers = (await db.getOne('SELECT COUNT(*) as count FROM customers')).count;
    stats.total_products = (await db.getOne('SELECT COUNT(*) as count FROM products')).count;
    stats.pending_orders = (await db.getOne("SELECT COUNT(*) as count FROM orders WHERE status = 'Processing'")).count;
    stats.low_stock = (await db.getOne('SELECT COUNT(*) as count FROM products WHERE stock < 10')).count;
    
    stats.recent_orders = (await db.query('SELECT o.id, o.total, o.status, o.created_at, c.name as customer_name FROM orders o LEFT JOIN customers c ON o.customer_id = c.id ORDER BY o.created_at DESC LIMIT 5')).rows;
    stats.top_products = (await db.query("SELECT p.name, p.image, SUM(oi.quantity) as sold, SUM(oi.price * oi.quantity) as revenue FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN orders o ON oi.order_id = o.id WHERE o.status != 'Cancelled' GROUP BY p.id, p.name, p.image ORDER BY sold DESC LIMIT 5")).rows;
    stats.sales_by_day = (await db.query("SELECT date_trunc('day', o.created_at) as date, SUM(o.total) as total FROM orders o WHERE o.status != 'Cancelled' AND o.created_at >= NOW() - INTERVAL '30 days' GROUP BY 1 ORDER BY 1")).rows;
    stats.sales_by_category = (await db.query("SELECT p.category, SUM(oi.price * oi.quantity) as revenue FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN orders o ON oi.order_id = o.id WHERE o.status != 'Cancelled' GROUP BY p.category")).rows;
    
    res.json(stats);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── AUTH API ──
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query('INSERT INTO customers (name, email, password_hash, phone, address) VALUES ($1, $2, $3, $4, $5) RETURNING *', [name, email, hash, phone || '', address || '']);
    const user = { id: rows[0].id, name, email };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ user, token });
  } catch (err) {
    // PostgreSQL unique constraint violation
    if (err.code === '23505' || (err.message && err.message.includes('unique constraint'))) {
      return res.status(400).json({ error: 'This email is already registered. Please login instead.' });
    }
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await db.getOne('SELECT * FROM customers WHERE email = $1', [email]);
    if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ user: { id: user.id, name: user.name, email: user.email }, token });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const admin = await db.getOne('SELECT * FROM admin_users WHERE username = $1 AND password = $2', [username, password]);
    if (admin) {
      const token = jwt.sign({ id: admin.id, username: admin.username, role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
      res.json({ success: true, token });
    } else res.status(401).json({ error: 'Invalid' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.listen(PORT, () => {
  console.log(`🚀 GetSmart Cloud Server running at http://localhost:${PORT}`);
});
