const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "data", "orders.json");

function ensureFile() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, "[]", "utf8");
  }
}

function readOrders() {
  ensureFile();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  ensureFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(orders, null, 2), "utf8");
}

module.exports = { readOrders, writeOrders };
