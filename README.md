# 🛍️ GetSmart - Full-Stack E-commerce Platform

GetSmart is a modern, responsive full-stack e-commerce application built with React, Express, and SQLite. It features a premium storefront for customers and a comprehensive ERP dashboard for administrators.

## ✨ Key Features

### 🛒 Storefront (Customer Facing)
- **Modern UI/UX**: Built with Framer Motion for smooth transitions and a premium feel.
- **Product Discovery**: Dynamic categories (Men, Women, Kids), search, and real-time sorting/filtering.
- **Smart Cart & Wishlist**: Persistent cart management with stock validation.
- **Live Chat Support**: Integrated real-time chat with administrative support.
- **Order Tracking**: Visual timeline for order status (Processing → Shipped → Delivered).
- **Localized Checkout**: Supports Easypaisa, Bank Transfer, and COD.

### 📊 Admin ERP (Manager Facing)
- **Sales Analytics**: Real-time dashboard showing total revenue, order counts, and top products.
- **Inventory Management**: Full CRUD operations for products with image upload support.
- **Order Processing**: Detailed order management, status updates, and customer history.
- **Live Support Center**: Chat interface to respond to customer inquiries in real-time.
- **Customer Insights**: View customer spending habits and order frequency.

## 🛠️ Technology Stack
- **Frontend**: React, Vite, Framer Motion, Lucide Icons.
- **Backend**: Node.js, Express.
- **Database**: SQLite (via `better-sqlite3`).
- **Styling**: Vanilla CSS (Modern CSS Variables & Glassmorphism).

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the backend server:
   ```bash
   node server/index.js
   ```
4. Start the frontend development server:
   ```bash
   npm run dev
   ```

## 📜 License
This project is for educational purposes. All rights reserved.
