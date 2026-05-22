const API = '/api';
let currentPage = 'dashboard';
let pagePollingInterval = null;

// ═══════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-user').value;
  const password = document.getElementById('login-pass').value;
  try {
    const res = await fetch(`${API}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (data.success) {
      localStorage.setItem('gs_admin_token', data.token);
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      loadPage('dashboard');
    } else {
      document.getElementById('login-error').textContent = 'Invalid credentials';
    }
  } catch (err) {
    document.getElementById('login-error').textContent = 'Server not reachable';
  }
});

// Check existing session
if (localStorage.getItem('gs_admin_token')) {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  loadPage('dashboard');
}

document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.removeItem('gs_admin_token');
  location.reload();
});

// ═══════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════
document.querySelectorAll('.nav-item[data-page]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadPage(btn.dataset.page);
    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
  });
});

document.getElementById('menu-toggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// ═══════════════════════════════════════════
// PAGE ROUTER
// ═══════════════════════════════════════════
async function loadPage(page) {
  if (pagePollingInterval) {
    clearInterval(pagePollingInterval);
    pagePollingInterval = null;
  }
  currentPage = page;
  const titles = { dashboard: 'Dashboard', products: 'Products', orders: 'Orders', customers: 'Customers', messages: 'Messages', settings: 'Site Settings' };
  document.getElementById('page-title').textContent = titles[page] || page;

  const render = async () => {
    switch (page) {
      case 'dashboard': return renderDashboard();
      case 'products': return renderProducts();
      case 'orders': return renderOrders();
      case 'customers': return renderCustomers();
      case 'messages': return renderMessages();
      case 'settings': return renderSettings();
    }
  };

  await render();

  if (page === 'orders') {
    pagePollingInterval = setInterval(render, 5000);
  }
}

// ═══════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════
async function renderDashboard() {
  const data = await fetch(`${API}/dashboard`).then(r => r.json());
  const content = document.getElementById('page-content');

  // Update message badge
  const badge = document.getElementById('msg-badge');
  badge.textContent = data.unread_messages > 0 ? data.unread_messages : '';

  content.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Total Revenue</div>
        <div class="stat-value">Rs. ${Number(data.total_sales).toLocaleString()}</div>
        <span class="stat-tag success">Live</span>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Orders</div>
        <div class="stat-value">${data.total_orders}</div>
        <span class="stat-tag info">${data.pending_orders} pending</span>
      </div>
      <div class="stat-card">
        <div class="stat-label">Customers</div>
        <div class="stat-value">${data.total_customers}</div>
        <span class="stat-tag success">Active</span>
      </div>
      <div class="stat-card">
        <div class="stat-label">Products</div>
        <div class="stat-value">${data.total_products}</div>
        <span class="stat-tag ${data.low_stock > 0 ? 'danger' : 'success'}">${data.low_stock} low stock</span>
      </div>
    </div>

    <div class="two-col" style="margin-bottom: 24px;">
      <div class="card">
        <div class="card-header"><h3>Revenue Trend (Last 30 Days)</h3></div>
        <div class="card-body" style="padding: 16px;">
          <canvas id="salesChart" height="150"></canvas>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>Sales by Category</h3></div>
        <div class="card-body" style="padding: 16px;">
          <canvas id="categoryChart" height="150"></canvas>
        </div>
      </div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-header"><h3>Recent Orders</h3></div>
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            ${data.recent_orders.map(o => `
              <tr>
                <td>#GS-${String(o.id).padStart(3, '0')}</td>
                <td>${o.customer_name || 'Guest'}</td>
                <td>Rs. ${Number(o.total).toLocaleString()}</td>
                <td><span class="status-badge ${o.status.toLowerCase().replace(/\s+/g, '-')}">${o.status}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="card">
        <div class="card-header"><h3>Top Products</h3></div>
        <table>
          <thead><tr><th></th><th>Product</th><th>Sold</th><th>Revenue</th></tr></thead>
          <tbody>
            ${data.top_products.map(p => `
              <tr>
                <td><img src="${p.image}" class="product-thumb" alt=""></td>
                <td>${p.name}</td>
                <td>${p.sold}</td>
                <td>Rs. ${Number(p.revenue).toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderCharts(data);
}

function renderCharts(data) {
  const ctxSales = document.getElementById('salesChart').getContext('2d');
  new Chart(ctxSales, {
    type: 'line',
    data: {
      labels: data.sales_by_day.map(d => d.date),
      datasets: [{
        label: 'Daily Revenue',
        data: data.sales_by_day.map(d => d.total),
        borderColor: '#007AFF',
        backgroundColor: 'rgba(0,122,255,0.1)',
        fill: true,
        tension: 0.4,
        borderWidth: 3
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.03)' } }, x: { grid: { display: false } } }
    }
  });

  const ctxCat = document.getElementById('categoryChart').getContext('2d');
  new Chart(ctxCat, {
    type: 'doughnut',
    data: {
      labels: data.sales_by_category.map(c => c.category),
      datasets: [{
        data: data.sales_by_category.map(c => c.revenue),
        backgroundColor: ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom' } },
      cutout: '70%'
    }
  });
}

// ═══════════════════════════════════════════
// PRODUCTS
// ═══════════════════════════════════════════
async function renderProducts() {
  const products = await fetch(`${API}/products`).then(r => r.json());
  const content = document.getElementById('page-content');

  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>All Products (${products.length})</h3>
        <button class="btn-sm" id="add-product-btn">+ Add Product</button>
      </div>
      <table>
        <thead><tr><th></th><th>Name</th><th>Category</th><th>Sizes</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
        <tbody>
          ${products.map(p => `
            <tr>
              <td><img src="${p.image || 'https://via.placeholder.com/44'}" class="product-thumb" alt=""></td>
              <td><strong>${p.name}</strong></td>
              <td>${p.category}</td>
              <td><div class="size-tags">${(p.sizes || '').split(',').filter(Boolean).map(s => `<span class="size-tag">${s.trim()}</span>`).join('') || '<span style="color:var(--text-muted)">—</span>'}</div></td>
              <td>Rs. ${Number(p.price).toLocaleString()}</td>
              <td><span class="status-badge ${p.stock < 10 ? 'cancelled' : 'delivered'}">${p.stock}</span></td>
              <td class="action-btns">
                <button class="btn-edit" onclick="editProduct(${p.id})">Edit</button>
                <button class="btn-danger" onclick="deleteProduct(${p.id})">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('add-product-btn').addEventListener('click', () => showProductModal());
}

// ── Unified Product Modal (Add + Edit) ──
function showProductModal(product = null) {
  const isEdit = !!product;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h3>${isEdit ? 'Edit Product' : 'Add New Product'}</h3>
      <form id="product-form">
        <div class="drop-zone" id="drop-zone">
          <input type="file" accept="image/*" id="product-image-input">
          <div id="drop-placeholder" ${isEdit && product.image ? 'style="display:none"' : ''}>
            <div style="font-size: 32px; margin-bottom: 8px;">📷</div>
            <div style="font-weight: 600;">Drag & drop product image</div>
            <div style="font-size: 12px; margin-top: 4px;">or click to browse</div>
          </div>
          <img id="preview-img" src="${isEdit && product.image ? product.image : ''}" alt="" style="${isEdit && product.image ? 'display:block' : 'display:none'}">
          ${isEdit && product.image ? '<button type="button" class="btn-change-img" id="change-img-btn">Change Image</button>' : ''}
        </div>

        <div class="two-col">
          <div class="form-group"><label>Product Name</label><input type="text" id="p-name" value="${isEdit ? product.name : ''}" required></div>
          <div class="form-group"><label>Category</label>
            <select id="p-category">
              <option ${isEdit && product.category === 'Men' ? 'selected' : ''}>Men</option>
              <option ${isEdit && product.category === 'Women' ? 'selected' : ''}>Women</option>
              <option ${isEdit && product.category === 'Kids' ? 'selected' : ''}>Kids</option>
            </select>
          </div>
        </div>
        <div class="two-col">
          <div class="form-group"><label>Price (Rs.)</label><input type="number" id="p-price" value="${isEdit ? product.price : ''}" required></div>
          <div class="form-group"><label>Stock Quantity</label><input type="number" id="p-stock" value="${isEdit ? product.stock : 0}"></div>
        </div>
        <div class="two-col">
          <div class="form-group"><label>Old Price</label><input type="number" id="p-old-price" value="${isEdit && product.old_price ? product.old_price : ''}"></div>
          <div class="form-group"><label>Discount (%)</label><input type="text" id="p-discount" value="${isEdit && product.discount ? product.discount : ''}" placeholder="e.g. 20%"></div>
        </div>
        <div class="form-group">
          <label>Available Sizes</label>
          <input type="text" id="p-sizes" value="${isEdit && product.sizes ? product.sizes : ''}" placeholder="e.g. S,M,L,XL or 28,30,32,34">
          <small style="color:var(--text-muted);font-size:11px;margin-top:4px;display:block;">Separate sizes with commas</small>
        </div>
        <div class="form-group"><label>Description</label><textarea id="p-desc">${isEdit && product.description ? product.description : ''}</textarea></div>
        <div class="form-group"><label>Product Video URL (YouTube/MP4)</label><input type="text" id="p-video" value="${isEdit && product.video_url ? product.video_url : ''}" placeholder="https://youtube.com/embed/..."></div>

        <div class="modal-actions">
          <button type="button" class="btn-ghost" id="cancel-modal">Cancel</button>
          <button type="submit" class="btn-sm">${isEdit ? 'Save Changes' : 'Add Product'}</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);

  // Image handling
  let imageData = isEdit ? (product.image || '') : '';
  const dropZone = overlay.querySelector('#drop-zone');
  const fileInput = overlay.querySelector('#product-image-input');
  const preview = overlay.querySelector('#preview-img');
  const placeholder = overlay.querySelector('#drop-placeholder');
  const changeBtn = overlay.querySelector('#change-img-btn');

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      imageData = e.target.result;
      preview.src = imageData;
      preview.style.display = 'block';
      placeholder.style.display = 'none';
      if (changeBtn) changeBtn.style.display = 'inline-flex';
    };
    reader.readAsDataURL(file);
  };

  fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('active'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('active'));
  dropZone.addEventListener('drop', (e) => { e.preventDefault(); dropZone.classList.remove('active'); handleFile(e.dataTransfer.files[0]); });

  // Change image button (edit mode)
  if (changeBtn) {
    changeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });
  }

  // Auto-calculate discount when price or old price changes
  const priceInput = overlay.querySelector('#p-price');
  const oldPriceInput = overlay.querySelector('#p-old-price');
  const discountInput = overlay.querySelector('#p-discount');

  const calcDiscount = () => {
    const price = Number(priceInput.value);
    const oldPrice = Number(oldPriceInput.value);
    if (price > 0 && oldPrice > 0 && oldPrice > price) {
      const pct = Math.round(((oldPrice - price) / oldPrice) * 100);
      discountInput.value = pct + '%';
    } else if (price > 0 && oldPrice > 0 && oldPrice <= price) {
      discountInput.value = '';
    }
  };

  priceInput.addEventListener('input', calcDiscount);
  oldPriceInput.addEventListener('input', calcDiscount);

  overlay.querySelector('#cancel-modal').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  overlay.querySelector('#product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      name: document.getElementById('p-name').value,
      category: document.getElementById('p-category').value,
      price: Number(document.getElementById('p-price').value),
      old_price: Number(document.getElementById('p-old-price').value) || null,
      discount: document.getElementById('p-discount').value,
      stock: Number(document.getElementById('p-stock').value),
      sizes: document.getElementById('p-sizes').value,
      description: document.getElementById('p-desc').value,
      image: imageData || '',
      video_url: document.getElementById('p-video').value
    };

    if (isEdit) {
      await fetch(`${API}/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } else {
      await fetch(`${API}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    }

    overlay.remove();
    renderProducts();
  });
}

// ── Edit Product (fetches current data and opens modal) ──
async function editProduct(id) {
  const product = await fetch(`${API}/products/${id}`).then(r => r.json());
  showProductModal(product);
}

async function deleteProduct(id) {
  if (!confirm('Delete this product permanently?')) return;
  await fetch(`${API}/products/${id}`, { method: 'DELETE' });
  renderProducts();
}

// ═══════════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════════
let _ordersCache = [];

async function renderOrders() {
  const searchInputBefore = document.getElementById('order-search');
  const searchQuery = searchInputBefore ? searchInputBefore.value : '';
  const activeElementId = document.activeElement ? document.activeElement.id : '';

  const orders = await fetch(`${API}/orders`).then(r => r.json());
  _ordersCache = orders;
  const content = document.getElementById('page-content');

  // Verify we are still on the orders page so a background fetch doesn't overwrite a different page
  if (currentPage !== 'orders') return;

  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div style="display:flex;align-items:center;gap:16px;">
          <h3>All Orders (${orders.length})</h3>
          <input type="text" id="order-search" placeholder="Search orders..." style="padding:8px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-input);color:var(--text-primary);font-size:13px;width:250px;">
        </div>
        <button class="btn-outline-sm" id="export-orders-btn">Export to CSV</button>
      </div>
      <table id="orders-table">
        <thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${orders.map(o => `
            <tr style="cursor:pointer" data-id="${o.id}" data-search="${String(o.id).toLowerCase()} ${o.customer_name?.toLowerCase()} ${o.customer_email?.toLowerCase()}" onclick="showOrderDetail(${o.id})">
              <td><strong>#GS-${String(o.id).padStart(3, '0')}</strong></td>
              <td>${o.customer_name || 'Guest'}<br><small style="color:var(--text-muted)">${o.customer_email || ''}</small></td>
              <td>${o.items.length} item(s)</td>
              <td>Rs. ${Number(o.total).toLocaleString()}</td>
              <td><span class="status-badge ${o.status.toLowerCase().replace(/\s+/g, '-')}">${o.status}</span></td>
              <td>
                <select onclick="event.stopPropagation()" onchange="updateOrderStatus(${o.id}, this.value)" style="background:var(--bg-input);color:var(--text-primary);border:1px solid var(--border);border-radius:6px;padding:6px 10px;font-size:12px;font-weight:600;">
                  ${['Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'].map(s => 
                    `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`
                  ).join('')}
                </select>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('export-orders-btn').addEventListener('click', () => exportOrdersToCSV(orders));
  
  const searchInput = document.getElementById('order-search');
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value.toLowerCase();
    document.querySelectorAll('#orders-table tbody tr').forEach(tr => {
      tr.style.display = tr.dataset.search.includes(val) ? '' : 'none';
    });
  });

  // Restore search query and focus if previously active
  if (searchInput && searchQuery) {
    searchInput.value = searchQuery;
    document.querySelectorAll('#orders-table tbody tr').forEach(tr => {
      tr.style.display = tr.dataset.search.includes(searchQuery.toLowerCase()) ? '' : 'none';
    });
    if (activeElementId === 'order-search') {
      searchInput.focus();
    }
  }
}

function exportOrdersToCSV(orders) {
  const headers = ['Order ID', 'Customer Name', 'Customer Email', 'Items Count', 'Total Amount', 'Status', 'Date', 'Payment Method'];
  const rows = orders.map(o => [
    `GS-${String(o.id).padStart(3, '0')}`,
    o.customer_name || 'Guest',
    o.customer_email || '',
    o.items.length,
    o.total,
    o.status,
    new Date(o.created_at).toISOString(),
    o.payment_method || 'Card'
  ]);

  const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `getsmart_orders_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function showOrderDetail(id) {
  const order = _ordersCache.find(o => o.id === id);
  if (!order) return;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" style="width:600px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
        <h3 style="margin:0;">Order #GS-${String(order.id).padStart(3, '0')}</h3>
        <span class="status-badge ${order.status.toLowerCase().replace(/\s+/g, '-')}" style="font-size:13px;">${order.status}</span>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px;">
        <div style="background:var(--bg-body);padding:16px;border-radius:10px;">
          <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;font-weight:600;margin-bottom:6px;">Customer</div>
          <div style="font-weight:700;font-size:15px;">${order.customer_name || 'Guest'}</div>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${order.customer_email || '—'}</div>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${order.customer_phone || '—'}</div>
        </div>
        <div style="background:var(--bg-body);padding:16px;border-radius:10px;">
          <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;font-weight:600;margin-bottom:6px;">Order Info</div>
          <div style="font-size:13px;color:var(--text-secondary);">Date: <strong style="color:var(--text-primary)">${new Date(order.created_at).toLocaleDateString('en-PK', {year:'numeric',month:'short',day:'numeric'})}</strong></div>
          <div style="font-size:13px;color:var(--text-secondary);margin-top:4px;">Payment: <strong style="color:var(--text-primary)">${order.payment_method || 'Card'}</strong></div>
          <div style="font-size:13px;color:var(--text-secondary);margin-top:4px;">Shipping: <strong style="color:var(--text-primary)">Rs. ${Number(order.shipping || 250).toLocaleString()}</strong></div>
        </div>
      </div>

      <div style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">Items (${order.items.length})</div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:24px;">
        ${order.items.map(item => `
          <div style="display:flex;gap:14px;align-items:center;padding:12px;background:var(--bg-body);border-radius:10px;">
            ${item.product_image ? `<img src="${item.product_image}" style="width:48px;height:48px;border-radius:8px;object-fit:cover;border:1px solid var(--border);" alt="">` : '<div style="width:48px;height:48px;border-radius:8px;background:var(--border);"></div>'}
            <div style="flex:1;">
              <div style="font-weight:700;font-size:14px;">${item.product_name || 'Product'}</div>
              <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Qty: ${item.quantity}${item.size ? ` • Size: ${item.size}` : ''}</div>
            </div>
            <div style="font-weight:700;font-size:14px;">Rs. ${Number(item.price * item.quantity).toLocaleString()}</div>
          </div>
        `).join('')}
      </div>

      <div style="border-top:1px solid var(--border);padding-top:16px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:14px;">
          <span style="color:var(--text-secondary);">Subtotal</span>
          <span style="font-weight:600;">Rs. ${Number(order.subtotal || order.total - 250).toLocaleString()}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:14px;">
          <span style="color:var(--text-secondary);">Shipping</span>
          <span style="font-weight:600;">Rs. ${Number(order.shipping || 250).toLocaleString()}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding-top:12px;border-top:1px solid var(--border);">
          <span style="font-size:16px;font-weight:700;">Total</span>
          <span style="font-size:18px;font-weight:800;color:var(--accent-hover);">Rs. ${Number(order.total).toLocaleString()}</span>
        </div>
      </div>

      <div class="modal-actions" style="margin-top:24px;">
        <button class="btn-ghost" id="close-order-modal">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#close-order-modal').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
}

async function updateOrderStatus(id, status) {
  await fetch(`${API}/orders/${id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  renderOrders();
}

// ═══════════════════════════════════════════
// CUSTOMERS
// ═══════════════════════════════════════════
async function renderCustomers() {
  const customers = await fetch(`${API}/customers`).then(r => r.json());
  const content = document.getElementById('page-content');

  content.innerHTML = `
    <div class="card">
      <div class="card-header"><h3>All Customers (${customers.length})</h3></div>
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Total Spent</th></tr></thead>
        <tbody>
          ${customers.map(c => `
            <tr>
              <td><strong>${c.name}</strong></td>
              <td>${c.email}</td>
              <td>${c.phone || '—'}</td>
              <td>${c.total_orders}</td>
              <td>Rs. ${Number(c.total_spent).toLocaleString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ═══════════════════════════════════════════
// MESSAGES
// ═══════════════════════════════════════════
// ═══════════════════════════════════════════
// LIVE CHAT
// ═══════════════════════════════════════════
let activeChatEmail = null;
let chatPollingInterval = null;

async function renderMessages() {
  const sessions = await fetch(`${API}/admin/chat/sessions`).then(r => r.json());
  const content = document.getElementById('page-content');

  content.innerHTML = `
    <div class="two-col" style="height: calc(100vh - 200px); gap: 0; background: var(--bg-card); border-radius: 12px; overflow: hidden; border: 1px solid var(--border);">
      <div style="width: 300px; border-right: 1px solid var(--border); display: flex; flex-direction: column;">
        <div style="padding: 20px; border-bottom: 1px solid var(--border); font-weight: 700;">Chat Sessions</div>
        <div style="flex: 1; overflow-y: auto;" id="chat-sessions-list">
          ${sessions.map(s => `
            <div class="chat-session-item ${activeChatEmail === s.user_email ? 'active' : ''}" 
                 onclick="openChat('${s.user_email}')">
              <div style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">${s.user_email}</div>
              <div style="font-size: 12px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${s.last_message || 'No messages'}
              </div>
            </div>
          `).join('')}
          ${sessions.length === 0 ? '<div style="padding: 40px 20px; text-align: center; color: var(--text-muted);">No active chats</div>' : ''}
        </div>
      </div>
      <div style="flex: 1; display: flex; flex-direction: column; background: var(--bg-body);" id="chat-window-container">
        ${activeChatEmail ? '<div style="padding: 20px; text-align: center;">Loading chat...</div>' : '<div style="margin: auto; text-align: center; color: var(--text-muted);">Select a session to start chatting</div>'}
      </div>
    </div>
  `;

  if (activeChatEmail) {
    setupChatWindow(activeChatEmail);
  }
}

async function openChat(email) {
  activeChatEmail = email;
  renderMessages();
}

async function setupChatWindow(email) {
  const container = document.getElementById('chat-window-container');
  
  const refreshChat = async () => {
    if (activeChatEmail !== email) return;
    const messages = await fetch(`${API}/chat/${email}`).then(r => r.json());
    const msgList = document.getElementById('chat-messages-list');
    if (!msgList) return;

    const html = messages.map(m => `
      <div style="align-self: ${m.sender === 'admin' ? 'flex-end' : 'flex-start'}; 
                  max-width: 70%; padding: 10px 14px; border-radius: 12px;
                  background: ${m.sender === 'admin' ? 'var(--accent)' : 'var(--bg-card)'};
                  color: ${m.sender === 'admin' ? 'white' : 'var(--text-primary)'};
                  border: 1px solid var(--border);
                  box-shadow: 0 1px 2px rgba(0,0,0,0.2); font-size: 14px;">
        ${m.message}
      </div>
    `).join('');

    if (msgList.innerHTML !== html) {
      msgList.innerHTML = html;
      msgList.scrollTop = msgList.scrollHeight;
    }
  };

  container.innerHTML = `
    <div style="padding: 15px 20px; background: var(--bg-card); border-bottom: 1px solid var(--border); font-weight: 600;">
      Chat with ${email}
    </div>
    <div id="chat-messages-list" style="flex: 1; padding: 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
    </div>
    <div style="padding: 15px; background: var(--bg-card); border-top: 1px solid var(--border); display: flex; gap: 10px;">
      <input type="text" id="chat-input" placeholder="Type a response..." style="flex: 1; padding: 10px 15px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-input); color: var(--text-primary);">
      <button class="btn-sm" onclick="sendAdminMessage()">Send</button>
    </div>
  `;

  document.getElementById('chat-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendAdminMessage();
  });

  refreshChat();
  if (chatPollingInterval) clearInterval(chatPollingInterval);
  chatPollingInterval = setInterval(refreshChat, 3000);
}

async function sendAdminMessage() {
  const input = document.getElementById('chat-input');
  const msg = input.value.trim();
  if (!msg || !activeChatEmail) return;

  await fetch(`${API}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_email: activeChatEmail, message: msg, sender: 'admin' })
  });

  input.value = '';
  // Force immediate refresh
  const email = activeChatEmail;
  const messages = await fetch(`${API}/chat/${email}`).then(r => r.json());
  const msgList = document.getElementById('chat-messages-list');
  if (msgList) {
    msgList.innerHTML = messages.map(m => `
      <div style="align-self: ${m.sender === 'admin' ? 'flex-end' : 'flex-start'}; 
                  max-width: 70%; padding: 10px 14px; border-radius: 12px;
                  background: ${m.sender === 'admin' ? 'var(--accent)' : 'var(--bg-card)'};
                  color: ${m.sender === 'admin' ? 'white' : 'var(--text-primary)'};
                  border: 1px solid var(--border);
                  box-shadow: 0 1px 2px rgba(0,0,0,0.2); font-size: 14px;">
        ${m.message}
      </div>
    `).join('');
    msgList.scrollTop = msgList.scrollHeight;
  }
}
// ═══════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════
async function renderSettings() {
  const settings = await fetch(`${API}/settings`).then(r => r.json());
  const content = document.getElementById('page-content');

  content.innerHTML = `
    <div class="card" style="max-width: 600px;">
      <div class="card-header"><h3>Site-wide Settings</h3></div>
      <div class="card-body" style="padding: 24px;">
        <form id="settings-form">
          <div class="form-group">
            <label>Promo Bar Text (Top of site)</label>
            <input type="text" id="s-promo-text" value="${settings.promo_text || ''}" placeholder="e.g. 🎉 FREE SHIPPING OVER RS. 5,000">
          </div>
          
          <div class="form-group">
            <label>Flash Sale End Date & Time</label>
            <input type="datetime-local" id="s-flash-end" value="${(settings.flash_sale_end || '').substring(0, 16)}">
            <small style="color:var(--text-muted);display:block;margin-top:4px;">When this time passes, the sale timer will hide or reset.</small>
          </div>

          <div class="form-group">
            <label>Maintenance Mode</label>
            <select id="s-maintenance">
              <option value="false" ${settings.is_maintenance === 'false' ? 'selected' : ''}>Off (Live)</option>
              <option value="true" ${settings.is_maintenance === 'true' ? 'selected' : ''}>On (Site Offline)</option>
            </select>
          </div>

          <div style="margin-top: 32px;">
            <button type="submit" class="btn-primary-full">Save Settings</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      promo_text: document.getElementById('s-promo-text').value,
      flash_sale_end: document.getElementById('s-flash-end').value,
      is_maintenance: document.getElementById('s-maintenance').value
    };

    const res = await fetch(`${API}/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    
    if (res.ok) alert('Settings saved successfully!');
  });
}
