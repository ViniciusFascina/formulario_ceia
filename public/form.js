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

const itemsContainer = document.getElementById("items-container");
const addItemBtn = document.getElementById("add-item-btn");
const totalValueEl = document.getElementById("total-value");
const form = document.getElementById("order-form");
const errorBanner = document.getElementById("error-banner");
const submitBtn = document.getElementById("submit-btn");

let itemCount = 0;

function formatBRL(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatPhone(value) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);

  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${ddd}`;

  if (rest.length <= 4) {
    return `(${ddd}) ${rest}`;
  }
  if (digits.length <= 10) {
    return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
  }
  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5, 9)}`;
}

const phoneInput = document.getElementById("phone");
phoneInput.addEventListener("input", () => {
  const cursorWasAtEnd = phoneInput.selectionEnd === phoneInput.value.length;
  phoneInput.value = formatPhone(phoneInput.value);
  if (cursorWasAtEnd) {
    phoneInput.selectionStart = phoneInput.selectionEnd = phoneInput.value.length;
  }
});

function createItemRow() {
  itemCount += 1;
  const rowId = `item-${itemCount}`;
  const row = document.createElement("div");
  row.className = "item-row";
  row.dataset.rowId = rowId;
  row.innerHTML = `
    <div class="field">
      <label>Cor</label>
      <div class="item-color-options">
        <label class="color-option selected" data-value="branca">
          <input type="radio" class="item-color" name="color-${rowId}" value="branca" checked />
          Branca
        </label>
        <label class="color-option" data-value="preta">
          <input type="radio" class="item-color" name="color-${rowId}" value="preta" />
          Preta
        </label>
      </div>
    </div>
    <div class="field">
      <label>Tamanho</label>
      <select class="item-size">
        <option value="P">P</option>
        <option value="M">M</option>
        <option value="G">G</option>
        <option value="GG">GG</option>
        <option value="EXG">EXG</option>
        <option value="52">52</option>
        <option value="54">54</option>
        <option value="56">56</option>
      </select>
    </div>
    <div class="field">
      <label>Qtd.</label>
      <input type="number" class="item-qty" min="1" max="100" value="1" />
    </div>
    <button type="button" class="remove-item" title="Remover">&times;</button>
    <div class="subtotal">Subtotal: <span class="subtotal-value">R$ 55,00</span></div>
  `;

  row.querySelector(".remove-item").addEventListener("click", () => {
    row.remove();
    updateTotal();
  });
  row.querySelectorAll(".color-option").forEach((label) => {
    label.addEventListener("click", () => {
      row.querySelectorAll(".color-option").forEach((l) => l.classList.remove("selected"));
      label.classList.add("selected");
      label.querySelector("input").checked = true;
      updateTotal();
    });
  });
  row.querySelector(".item-size").addEventListener("change", updateTotal);
  row.querySelector(".item-qty").addEventListener("input", updateTotal);

  itemsContainer.appendChild(row);
  updateTotal();
}

function getItems() {
  return Array.from(itemsContainer.querySelectorAll(".item-row")).map((row) => {
    const color = row.querySelector(".item-color:checked").value;
    const size = row.querySelector(".item-size").value;
    const quantity = Math.max(1, parseInt(row.querySelector(".item-qty").value, 10) || 1);
    return { row, color, size, quantity };
  });
}

function updateTotal() {
  const items = getItems();
  let total = 0;
  items.forEach(({ row, size, quantity }) => {
    const unitPrice = SIZE_PRICES[size];
    const subtotal = unitPrice * quantity;
    total += subtotal;
    row.querySelector(".subtotal-value").textContent = formatBRL(subtotal);
  });
  totalValueEl.textContent = formatBRL(total);
}

addItemBtn.addEventListener("click", createItemRow);
createItemRow();

document.querySelectorAll(".payment-option").forEach((label) => {
  label.addEventListener("click", () => {
    document.querySelectorAll(".payment-option").forEach((l) => l.classList.remove("selected"));
    label.classList.add("selected");
    const input = label.querySelector("input");
    input.checked = true;
  });
});

function showError(message) {
  errorBanner.textContent = message;
  errorBanner.classList.add("show");
  errorBanner.scrollIntoView({ behavior: "smooth", block: "center" });
}

function clearError() {
  errorBanner.classList.remove("show");
  errorBanner.textContent = "";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();

  const fullName = document.getElementById("fullName").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const paymentMethodInput = document.querySelector('input[name="paymentMethod"]:checked');
  const items = getItems().map(({ color, size, quantity }) => ({ color, size, quantity }));

  if (!fullName) return showError("Informe o nome completo.");
  if (!phone) return showError("Informe o celular.");
  if (items.length === 0) return showError("Adicione ao menos uma camiseta.");
  if (!paymentMethodInput) return showError("Selecione a forma de pagamento.");

  const payload = {
    fullName,
    phone,
    items,
    paymentMethod: paymentMethodInput.value,
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "Enviando...";

  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      showError(data.error || "Não foi possível enviar o pedido.");
      submitBtn.disabled = false;
      submitBtn.textContent = "Enviar pedido";
      return;
    }

    showSuccess(data.order);
  } catch (err) {
    showError("Erro de conexão. Tente novamente.");
    submitBtn.disabled = false;
    submitBtn.textContent = "Enviar pedido";
  }
});

const PIX_KEY = "01784363000128";
const PIX_KEY_FORMATTED = "01.784.363/0001-28";

function showSuccess(order) {
  form.classList.add("hidden");
  const successScreen = document.getElementById("success-screen");
  const successMessage = document.getElementById("success-message");
  const successSummary = document.getElementById("success-summary");

  if (order.paymentMethod === "pix") {
    successMessage.innerHTML = `
      <div class="pix-key-row">
        <span>Chave Pix (CNPJ): <strong>${PIX_KEY_FORMATTED}</strong></span>
        <button type="button" id="copy-pix-key" class="copy-pix-btn">Copiar chave</button>
      </div>
      Após o pagamento, envie o comprovante para o WhatsApp
      <a href="https://wa.me/5511973270010" target="_blank" rel="noopener"><strong>(11) 97327-0010 — Rosa</strong></a>
      para confirmarmos seu pedido.
    `;

    const copyBtn = document.getElementById("copy-pix-key");
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(PIX_KEY);
      } catch (err) {
        const textarea = document.createElement("textarea");
        textarea.value = PIX_KEY;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      const originalText = copyBtn.textContent;
      copyBtn.textContent = "Copiado!";
      copyBtn.disabled = true;
      setTimeout(() => {
        copyBtn.textContent = originalText;
        copyBtn.disabled = false;
      }, 2000);
    });
  } else {
    successMessage.textContent =
      "Seu pedido está reservado. Ele só será contabilizado como confirmado após o pagamento em dinheiro na secretaria da CEIA.";
  }

  const itemsHtml = order.items
    .map(
      (item) =>
        `<div>${item.quantity}x Camiseta ${item.color} — ${item.size} (${formatBRL(item.unitPrice * item.quantity)})</div>`
    )
    .join("");

  successSummary.innerHTML = `
    <div><strong>Nome:</strong> ${order.fullName}</div>
    <div><strong>Celular:</strong> ${order.phone}</div>
    ${itemsHtml}
    <div><strong>Total:</strong> ${formatBRL(order.total)}</div>
    <div><strong>Pagamento:</strong> ${order.paymentMethod === "pix" ? "Pix" : "Dinheiro"}</div>
  `;

  successScreen.classList.remove("hidden");
  successScreen.scrollIntoView({ behavior: "smooth", block: "start" });
}
