const API_URL = '/api';
let currentToken = localStorage.getItem('gs_admin_token');

async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        const res = await fetch(`${API_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (data.success) {
            currentToken = data.token;
            localStorage.setItem('gs_admin_token', data.token);
            initPanel();
        } else {
            alert('Invalid credentials');
        }
    } catch (err) {
        alert('Server connection failed');
    }
}

function logout() {
    localStorage.removeItem('gs_admin_token');
    location.reload();
}

async function initPanel() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'flex';
    fetchStats();
    fetchOrders();
    fetchProducts();
}

async function fetchStats() {
    try {
        const res = await fetch(`${API_URL}/dashboard`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        document.getElementById('stat-sales').innerText = `Rs. ${Number(data.total_sales).toLocaleString()}`;
        document.getElementById('stat-orders').innerText = data.total_orders;
        document.getElementById('stat-customers').innerText = data.total_customers;
        document.getElementById('stat-low-stock').innerText = data.low_stock;
    } catch (err) {}
}

async function fetchOrders() {
    try {
        const res = await fetch(`${API_URL}/orders`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const orders = await res.json();
        const tbody = document.querySelector('#recent-orders-table tbody');
        tbody.innerHTML = orders.slice(0, 5).map(o => `
            <tr>
                <td>#GS-${String(o.id).padStart(3, '0')}</td>
                <td>${o.customer_name || 'Guest'}</td>
                <td>Rs. ${o.total}</td>
                <td><span class="status-pill status-${o.status}">${o.status}</span></td>
                <td>${new Date(o.created_at).toLocaleDateString()}</td>
            </tr>
        `).join('');
    } catch (err) {}
}

async function fetchProducts() {
    try {
        const res = await fetch(`${API_URL}/products`);
        const products = await res.json();
        const tbody = document.querySelector('#products-table tbody');
        tbody.innerHTML = products.map(p => `
            <tr>
                <td style="display: flex; align-items: center; gap: 12px;">
                    <img src="${p.image}" style="width: 32px; height: 32px; border-radius: 4px; object-fit: cover;">
                    ${p.name}
                </td>
                <td>${p.category}</td>
                <td>Rs. ${p.price}</td>
                <td>${p.stock}</td>
                <td>
                    <button onclick="deleteProduct(${p.id})" style="color: var(--danger); background: none; border: none; cursor: pointer;">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {}
}

function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(t => t.style.display = 'none');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById(`tab-${tabId}`).style.display = 'block';
    event.currentTarget.classList.add('active');
    document.getElementById('page-title').innerText = tabId.charAt(0).toUpperCase() + tabId.slice(1);
}

function openProductModal() { document.getElementById('product-modal').style.display = 'flex'; }
function closeProductModal() { document.getElementById('product-modal').style.display = 'none'; }

async function saveProduct(e) {
    e.preventDefault();
    const product = {
        name: document.getElementById('p-name').value,
        category: document.getElementById('p-category').value,
        price: Number(document.getElementById('p-price').value),
        stock: Number(document.getElementById('p-stock').value),
        image: document.getElementById('p-image').value,
        description: document.getElementById('p-description').value
    };
    
    try {
        const res = await fetch(`${API_URL}/products`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify(product)
        });
        if (res.ok) {
            closeProductModal();
            fetchProducts();
            fetchStats();
        }
    } catch (err) {}
}

async function deleteProduct(id) {
    if (!confirm('Are you sure?')) return;
    try {
        await fetch(`${API_URL}/products/${id}`, { 
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        fetchProducts();
    } catch (err) {}
}

if (currentToken) initPanel();
