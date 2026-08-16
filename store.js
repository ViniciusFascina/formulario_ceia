const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const DATA_FILE = path.join(__dirname, "data", "orders.json");
const DATABASE_URL = process.env.DATABASE_URL;

const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      ssl: DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false },
    })
  : null;

async function init() {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id UUID PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      items JSONB NOT NULL,
      payment_method TEXT NOT NULL,
      total NUMERIC NOT NULL,
      status TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL
    )
  `);
}

function rowToOrder(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    items: row.items,
    paymentMethod: row.payment_method,
    total: Number(row.total),
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

function ensureFile() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, "[]", "utf8");
  }
}

function readFileOrders() {
  ensureFile();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeFileOrders(orders) {
  ensureFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(orders, null, 2), "utf8");
}

async function getOrders() {
  if (pool) {
    const { rows } = await pool.query("SELECT * FROM orders ORDER BY created_at DESC");
    return rows.map(rowToOrder);
  }
  return readFileOrders().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

async function createOrder(order) {
  if (pool) {
    await pool.query(
      `INSERT INTO orders (id, full_name, phone, items, payment_method, total, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        order.id,
        order.fullName,
        order.phone,
        JSON.stringify(order.items),
        order.paymentMethod,
        order.total,
        order.status,
        order.createdAt,
      ]
    );
    return order;
  }
  const orders = readFileOrders();
  orders.push(order);
  writeFileOrders(orders);
  return order;
}

async function updateOrderStatus(id, status) {
  if (pool) {
    const { rows } = await pool.query(
      "UPDATE orders SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );
    return rows[0] ? rowToOrder(rows[0]) : null;
  }
  const orders = readFileOrders();
  const order = orders.find((o) => o.id === id);
  if (!order) return null;
  order.status = status;
  writeFileOrders(orders);
  return order;
}

module.exports = { init, getOrders, createOrder, updateOrderStatus };
