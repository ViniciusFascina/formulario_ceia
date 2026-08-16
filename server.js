const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const ExcelJS = require("exceljs");
const { init, getOrders, createOrder, updateOrderStatus } = require("./store");

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ceia2026";
const ADMIN_PASSWORD_HASH = bcrypt.hashSync(ADMIN_PASSWORD, 10);
const SESSION_SECRET = process.env.SESSION_SECRET || uuidv4();

const COLORS = ["branca", "preta"];
const SIZE_PRICES = {
  P: 55,
  M: 55,
  G: 55,
  GG: 55,
  EXG: 70,
  52: 70,
  54: 70,
  56: 70,
};
const PAYMENT_METHODS = ["dinheiro", "pix"];
const STATUSES = ["pendente", "pago", "cancelado"];
const PAYMENT_LABELS = { dinheiro: "Dinheiro", pix: "Pix" };
const STATUS_LABELS = { pendente: "Pendente", pago: "Pago", cancelado: "Cancelado" };

const app = express();
app.use(express.json());
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 8 },
  })
);
app.use(express.static(path.join(__dirname, "public")));

function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: "Não autenticado." });
}

// ---- Public: create order ----
app.post("/api/orders", async (req, res) => {
  const { fullName, phone, items, paymentMethod } = req.body || {};

  if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
    return res.status(400).json({ error: "Nome completo é obrigatório." });
  }
  if (!phone || typeof phone !== "string" || !phone.trim()) {
    return res.status(400).json({ error: "Celular é obrigatório." });
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return res.status(400).json({ error: "Forma de pagamento inválida." });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Selecione ao menos uma camiseta." });
  }

  let total = 0;
  const cleanItems = [];
  for (const item of items) {
    const { color, size, quantity } = item || {};
    if (!COLORS.includes(color)) {
      return res.status(400).json({ error: "Cor de camiseta inválida." });
    }
    if (!Object.prototype.hasOwnProperty.call(SIZE_PRICES, size)) {
      return res.status(400).json({ error: "Tamanho inválido." });
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      return res.status(400).json({ error: "Quantidade inválida." });
    }
    const unitPrice = SIZE_PRICES[size];
    total += unitPrice * qty;
    cleanItems.push({ color, size, quantity: qty, unitPrice });
  }

  const order = {
    id: uuidv4(),
    fullName: fullName.trim(),
    phone: phone.trim(),
    items: cleanItems,
    paymentMethod,
    total,
    status: "pendente",
    createdAt: new Date().toISOString(),
  };

  await createOrder(order);

  res.status(201).json({ order });
});

// ---- Admin auth ----
app.post("/api/admin/login", (req, res) => {
  const { password } = req.body || {};
  if (!password || !bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
    return res.status(401).json({ error: "Senha incorreta." });
  }
  req.session.isAdmin = true;
  res.json({ ok: true });
});

app.post("/api/admin/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/admin/session", (req, res) => {
  res.json({ isAdmin: !!(req.session && req.session.isAdmin) });
});

// ---- Admin: list & manage orders ----
app.get("/api/admin/orders", requireAuth, async (req, res) => {
  const orders = await getOrders();
  res.json({ orders });
});

app.get("/api/admin/orders/export", requireAuth, async (req, res) => {
  const orders = await getOrders();

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Pedidos");

  sheet.columns = [
    { header: "Nome completo", key: "fullName", width: 28 },
    { header: "Celular", key: "phone", width: 18 },
    { header: "Itens", key: "items", width: 55 },
    { header: "Forma de pagamento", key: "paymentMethod", width: 18 },
    { header: "Status", key: "status", width: 14 },
    { header: "Total", key: "total", width: 14 },
    { header: "Data/Hora", key: "createdAt", width: 20 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.getColumn("total").numFmt = '"R$" #,##0.00';

  orders.forEach((order) => {
    const itemsText = order.items
      .map((item) => `${item.quantity}x Camiseta ${item.color} - ${item.size}`)
      .join("; ");
    sheet.addRow({
      fullName: order.fullName,
      phone: order.phone,
      items: itemsText,
      paymentMethod: PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod,
      status: STATUS_LABELS[order.status] || order.status,
      total: order.total,
      createdAt: new Date(order.createdAt).toLocaleString("pt-BR"),
    });
  });

  const fileName = `pedidos-ceia-${new Date().toISOString().slice(0, 10)}.xlsx`;
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

  await workbook.xlsx.write(res);
  res.end();
});

app.patch("/api/admin/orders/:id", requireAuth, async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: "Status inválido." });
  }
  const order = await updateOrderStatus(req.params.id, status);
  if (!order) return res.status(404).json({ error: "Pedido não encontrado." });
  res.json({ order });
});

init()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CEIA - Formulário de camisetas rodando em http://localhost:${PORT}`);
      console.log(
        process.env.DATABASE_URL
          ? "Armazenamento: Postgres (DATABASE_URL definida)"
          : "Armazenamento: arquivo local data/orders.json (defina DATABASE_URL para usar Postgres)"
      );
      if (!process.env.ADMIN_PASSWORD) {
        console.log(`Senha padrão do admin: "${ADMIN_PASSWORD}" (defina ADMIN_PASSWORD para alterar)`);
      }
    });
  })
  .catch((err) => {
    console.error("Falha ao inicializar o banco de dados:", err);
    process.exit(1);
  });
