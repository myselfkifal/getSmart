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

app.use(express.json());
app.use(cors());

// Serve Static Files
const ROOT_DIR = path.resolve(__dirname, '..');
app.use(express.static(path.join(ROOT_DIR, 'dist')));
app.use('/admin', express.static(path.join(ROOT_DIR, 'admin')));

// Configure with your SMTP details for production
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

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
      <h1 style="color: #007AFF; text-align: center;">Order Confirmed!</h1>
      <p>Hi ${customer.name},</p>
      <p>Thank you for shopping with <strong>GetSmart</strong>. Your order <strong>#GS-${order_id}</strong> has been received and is being processed.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background: #f8f8f8;">
            <th style="padding: 10px; text-align: left;">Item</th>
            <th style="padding: 10px; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
        <tfoot>
          <tr>
            <td style="padding: 10px; font-weight: bold;">Total</td>
            <td style="padding: 10px; font-weight: bold; text-align: right;">Rs. ${total}</td>
          </tr>
        </tfoot>
      </table>

      <div style="background: #f0f7ff; padding: 15px; border-radius: 8px; font-size: 14px;">
        <p style="margin: 0;"><strong>Shipping Address:</strong><br/>${customer.address}</p>
      </div>

      <p style="margin-top: 30px; font-size: 12px; color: #888; text-align: center;">
        GetSmart Store - The Future of Fashion
      </p>
    </div>
  `;

  try {
    console.log(`📧 Sending confirmation email to ${customer.email}...`);
    // In production, uncomment the line below:
    // await transporter.sendMail({ from: '"GetSmart Support" <support@getsmart.com>', to: customer.email, subject: `Order Confirmed: #GS-${order_id}`, html });
    console.log(`✅ Email mock sent successfully to ${customer.email}`);
  } catch (err) {
    console.error('❌ Email failed:', err.message);
  }
};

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
  const { name, category, price, old_price, discount, stock, sizes, description, image, video_url } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });

  const result = db.prepare(`
    INSERT INTO products (name, category, price, old_price, discount, stock, sizes, description, image, video_url) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, category || 'Men', price, old_price || price * 1.2, discount || '', stock || 0, sizes || '', description || '', image || '', video_url || '');

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(product);
});

app.put('/api/products/:id', (req, res) => {
  const { name, category, price, old_price, discount, stock, sizes, description, image, video_url } = req.body;
  db.prepare(`
    UPDATE products SET name=?, category=?, price=?, old_price=?, discount=?, stock=?, sizes=?, description=?, image=?, video_url=?
    WHERE id=?
  `).run(name, category, price, old_price, discount, stock, sizes || '', description, image, video_url || '', req.params.id);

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
    // Fire and forget email sending
    sendOrderEmail({ customer, items, total, order_id: orderId });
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

  const salesByDay = db.prepare(`
    SELECT date(created_at) as date, SUM(total) as total 
    FROM orders 
    WHERE created_at >= date('now', '-30 days')
    GROUP BY date(created_at)
    ORDER BY date ASC
  `).all();

  const salesByCategory = db.prepare(`
    SELECT p.category, SUM(oi.price * oi.quantity) as revenue
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    GROUP BY p.category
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
    top_products: topProducts,
    sales_by_day: salesByDay,
    sales_by_category: salesByCategory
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
// ──── USER AUTH API ────
// ════════════════════════════════════════════
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' });

  try {
    const password_hash = await bcrypt.hash(password, 10);
    const result = db.prepare('INSERT INTO customers (name, email, password_hash, phone, address) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, password_hash, phone || '', address || '');
    
    const user = { id: result.lastInsertRowid, name, email };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already exists' });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM customers WHERE email = ?').get(email);
  
  if (!user || !user.password_hash) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user: { id: user.id, name: user.name, email: user.email }, token });
});

app.get('/api/auth/me', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json(decoded);
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// ════════════════════════════════════════════
// ──── ADMIN AUTH (updated) ────
// ════════════════════════════════════════════
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  // For admin we still keep it simple for this demo, but use JWT
  const admin = db.prepare('SELECT * FROM admin_users WHERE username = ? AND password = ?').get(username, password);
  if (admin) {
    const token = jwt.sign({ id: admin.id, username: admin.username, role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ success: true, token });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

// ════════════════════════════════════════════
app.post('/api/support/email', async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!email || !message) return res.status(400).json({ error: 'Email and message are required' });

  try {
    console.log(`📨 Sending support email from ${email}...`);
    // In production, uncomment the line below to notify the admin:
    // await transporter.sendMail({ from: email, to: 'admin@getsmart.com', subject: `Support: ${subject || 'Inquiry'}`, text: message });
    res.json({ success: true, message: 'Support email sent to admin' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n🚀 GetSmart API Server running at http://localhost:${PORT}`);
  console.log(`📊 Admin ERP Panel:  http://localhost:${PORT}/admin`);
  console.log(`🛍️  Store API:        http://localhost:${PORT}/api/products\n`);
});
