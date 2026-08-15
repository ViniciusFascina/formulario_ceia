const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("login-btn");
const loginError = document.getElementById("login-error");
const logoutBtn = document.getElementById("logout-btn");
const exportBtn = document.getElementById("export-btn");
const ordersList = document.getElementById("orders-list");
const emptyState = document.getElementById("empty-state");
const summaryStrip = document.getElementById("summary-strip");

const STATUS_LABELS = {
  pendente: "Pendente",
  pago: "Pago",
  cancelado: "Cancelado",
};

function formatBRL(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("pt-BR");
}

async function checkSession() {
  const res = await fetch("/api/admin/session");
  const data = await res.json();
  if (data.isAdmin) {
    showDashboard();
  } else {
    showLogin();
  }
}

function showLogin() {
  loginView.classList.remove("hidden");
  dashboardView.classList.add("hidden");
}

function showDashboard() {
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  loadOrders();
}

loginBtn.addEventListener("click", async () => {
  loginError.classList.remove("show");
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: passwordInput.value }),
  });
  const data = await res.json();
  if (!res.ok) {
    loginError.textContent = data.error || "Erro ao entrar.";
    loginError.classList.add("show");
    return;
  }
  passwordInput.value = "";
  showDashboard();
});

passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") loginBtn.click();
});

logoutBtn.addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  showLogin();
});

exportBtn.addEventListener("click", async () => {
  exportBtn.disabled = true;
  exportBtn.textContent = "Exportando...";
  try {
    const res = await fetch("/api/admin/orders/export");
    if (res.status === 401) {
      showLogin();
      return;
    }
    if (!res.ok) {
      alert("Não foi possível exportar os pedidos.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pedidos-ceia-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } finally {
    exportBtn.disabled = false;
    exportBtn.textContent = "Exportar para Excel";
  }
});

async function loadOrders() {
  const res = await fetch("/api/admin/orders");
  if (res.status === 401) {
    showLogin();
    return;
  }
  const data = await res.json();
  renderOrders(data.orders || []);
}

function renderSummary(orders) {
  const pendente = orders.filter((o) => o.status === "pendente").length;
  const pago = orders.filter((o) => o.status === "pago").length;
  const cancelado = orders.filter((o) => o.status === "cancelado").length;
  const totalPago = orders
    .filter((o) => o.status === "pago")
    .reduce((sum, o) => sum + o.total, 0);

  summaryStrip.innerHTML = `
    <div class="summary-chip">Total de pedidos<strong>${orders.length}</strong></div>
    <div class="summary-chip">Pendentes<strong>${pendente}</strong></div>
    <div class="summary-chip">Pagos<strong>${pago}</strong></div>
    <div class="summary-chip">Cancelados<strong>${cancelado}</strong></div>
    <div class="summary-chip">Arrecadado (pagos)<strong>${formatBRL(totalPago)}</strong></div>
  `;
}

function renderOrders(orders) {
  renderSummary(orders);

  if (orders.length === 0) {
    ordersList.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }
  emptyState.classList.add("hidden");

  ordersList.innerHTML = orders
    .map((order) => {
      const itemsHtml = order.items
        .map(
          (item) =>
            `<li><span>${item.quantity}x Camiseta ${item.color} — ${item.size}</span><span>${formatBRL(
              item.unitPrice * item.quantity
            )}</span></li>`
        )
        .join("");

      const actions = [];
      if (order.status !== "pago") {
        actions.push(`<button class="btn-mark-paid" data-id="${order.id}" data-status="pago">Marcar como pago</button>`);
      }
      if (order.status !== "pendente") {
        actions.push(`<button class="btn-mark-pending" data-id="${order.id}" data-status="pendente">Marcar como pendente</button>`);
      }
      if (order.status !== "cancelado") {
        actions.push(`<button class="btn-cancel" data-id="${order.id}" data-status="cancelado">Cancelar pedido</button>`);
      }

      return `
        <div class="order-card">
          <div class="order-card-top">
            <div>
              <h3>${escapeHtml(order.fullName)}</h3>
              <div class="order-meta">${escapeHtml(order.phone)} · ${formatDate(order.createdAt)} · Pagamento: ${
        order.paymentMethod === "pix" ? "Pix" : "Dinheiro"
      }</div>
            </div>
            <span class="status-badge status-${order.status}">${STATUS_LABELS[order.status]}</span>
          </div>
          <ul class="order-items">${itemsHtml}</ul>
          <div class="order-meta"><strong>Total: ${formatBRL(order.total)}</strong></div>
          <div class="order-actions">${actions.join("")}</div>
        </div>
      `;
    })
    .join("");

  ordersList.querySelectorAll("button[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => updateStatus(btn.dataset.id, btn.dataset.status));
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

async function updateStatus(id, status) {
  if (status === "cancelado" && !confirm("Tem certeza que deseja cancelar este pedido?")) {
    return;
  }
  const res = await fetch(`/api/admin/orders/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (res.status === 401) {
    showLogin();
    return;
  }
  loadOrders();
}

checkSession();
