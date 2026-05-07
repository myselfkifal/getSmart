import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'getsmart.db');

const db = new Database(dbPath);

console.log('🧹 Cleaning application data (keeping products)...');

const tables = ['order_items', 'orders', 'customers', 'chat_messages', 'messages'];

for (const table of tables) {
  try {
    db.prepare(`DELETE FROM ${table}`).run();
    console.log(`- Cleared ${table}`);
  } catch (err) {
    console.log(`- Skipping ${table} (not found or error)`);
  }
}

try {
  db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('orders', 'order_items', 'customers', 'chat_messages', 'messages')").run();
  console.log('✅ Sequence reset complete!');
} catch (err) {}

console.log('🚀 Done! Application data has been cleaned.');
db.close();
