import { createOrder, getCurrentUser } from "../supabaseClient.js";

const STORAGE_KEY = "koga-street-cart";
let cart = loadCart();

function loadCart() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  renderCart();
  updateCartBadge();
}

function keyFor(item) {
  return `${item.id}::${item.selectedSize || "Único"}`;
}

export function addToCart(product, quantity = 1) {
  const selectedSize = product.selectedSize || (Array.isArray(product.sizes) && product.sizes[0]) || "Único";
  const key = keyFor({ id: product.id, selectedSize });
  const existing = cart.find((item) => item.key === key);
  const normalized = {
    key,
    id: product.id,
    name: product.name,
    price: Number(product.price) || 0,
    image_url: product.image_url || "assets/img/koga-logo.png",
    selectedSize,
  };

  if (existing) existing.quantity = Math.min(20, existing.quantity + quantity);
  else cart.push({ ...normalized, quantity: Math.min(20, quantity) });

  saveCart();
  showCartToast(`${product.name} foi adicionado ao carrinho.`);
}

export function removeFromCart(key) {
  cart = cart.filter((item) => item.key !== key);
  saveCart();
}

export function changeCartQuantity(key, delta) {
  const item = cart.find((entry) => entry.key === key);
  if (!item) return;
  item.quantity = Math.max(1, Math.min(20, item.quantity + delta));
  saveCart();
}

export function getCart() {
  return [...cart];
}

export function getCartCount() {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

export function openCart() {
  const drawer = document.getElementById("cartDrawer");
  const backdrop = document.getElementById("cartBackdrop");
  if (!drawer || !backdrop) return;
  drawer.classList.remove("translate-x-full");
  backdrop.classList.remove("hidden");
  document.body.classList.add("overflow-hidden");
  renderCart();
}

export function closeCart() {
  const drawer = document.getElementById("cartDrawer");
  const backdrop = document.getElementById("cartBackdrop");
  if (!drawer || !backdrop) return;
  drawer.classList.add("translate-x-full");
  backdrop.classList.add("hidden");
  document.body.classList.remove("overflow-hidden");
}

export async function checkoutCart() {
  if (!cart.length) return;

  const user = await getCurrentUser();
  if (!user) {
    closeCart();
    window.dispatchEvent(new CustomEvent("koga:open-auth", { detail: { tab: "login" } }));
    alert("Entre na sua conta para finalizar o pedido.");
    return;
  }

  const button = document.getElementById("checkoutCartBtn");
  if (button) {
    button.disabled = true;
    button.textContent = "CRIANDO PEDIDO...";
  }

  try {
    const results = await Promise.all(cart.map((item) => createOrder({
      user_id: user.id,
      product_id: item.id,
      size: item.selectedSize,
      quantity: item.quantity,
      total: Number((item.price * item.quantity).toFixed(2)),
      status: "pending",
    })));

    const failed = results.find((result) => result.error);
    if (failed?.error) throw failed.error;

    cart = [];
    saveCart();
    closeCart();
    alert("Pedido criado com sucesso! O pagamento via Pix será conectado em breve.");
  } catch (error) {
    console.error(error);
    alert(error.message || "Não foi possível criar o pedido.");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "FINALIZAR PEDIDO";
    }
  }
}

function renderCart() {
  const container = document.getElementById("cartItems");
  const totalEl = document.getElementById("cartTotal");
  if (!container || !totalEl) return;

  if (!cart.length) {
    container.innerHTML = `
      <div class="h-full flex flex-col items-center justify-center text-center py-16">
        <i data-lucide="shopping-bag" class="w-10 h-10 stroke-[1] text-[var(--text-muted)] mb-4"></i>
        <p class="font-display text-lg text-[var(--text-main)]">Sua sacola está vazia</p>
        <p class="text-[var(--text-muted)] text-sm mt-2 font-light">Explore a coleção e encontre peças exclusivas.</p>
      </div>`;
    if (window.lucide) window.lucide.createIcons();
    totalEl.textContent = formatBRL(0);
    return;
  }

  container.innerHTML = cart.map((item) => `
    <div class="flex gap-5 py-5 border-b border-[var(--border-light)]">
      <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" class="w-20 h-24 object-cover rounded-sm bg-[var(--bg)]" />
      <div class="min-w-0 flex-1 flex flex-col justify-between">
        <div class="flex justify-between gap-3">
          <div>
            <h4 class="font-display text-base text-[var(--text-main)] truncate">${escapeHtml(item.name)}</h4>
            <p class="text-[var(--text-muted)] text-xs mt-1 font-light">Tamanho: ${escapeHtml(item.selectedSize)}</p>
          </div>
          <button type="button" data-remove="${escapeHtml(item.key)}" class="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors p-1" aria-label="Remover">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
        <div class="flex items-center justify-between mt-3">
          <div class="flex items-center border-subtle rounded-sm overflow-hidden bg-[var(--bg)]">
            <button type="button" data-minus="${escapeHtml(item.key)}" class="w-8 h-8 text-xs hover:bg-[var(--border-light)] transition-colors text-[var(--text-main)]">−</button>
            <span class="w-8 text-center text-xs font-medium">${item.quantity}</span>
            <button type="button" data-plus="${escapeHtml(item.key)}" class="w-8 h-8 text-xs hover:bg-[var(--border-light)] transition-colors text-[var(--text-main)]">+</button>
          </div>
          <span class="font-medium text-sm text-[var(--text-main)]">${formatBRL(item.price * item.quantity)}</span>
        </div>
      </div>
    </div>
  `).join("");

  if (window.lucide) window.lucide.createIcons();

  container.querySelectorAll("[data-remove]").forEach((button) => button.addEventListener("click", () => removeFromCart(button.dataset.remove)));
  container.querySelectorAll("[data-minus]").forEach((button) => button.addEventListener("click", () => changeCartQuantity(button.dataset.minus, -1)));
  container.querySelectorAll("[data-plus]").forEach((button) => button.addEventListener("click", () => changeCartQuantity(button.dataset.plus, 1)));

  totalEl.textContent = formatBRL(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));
}

export function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll("[data-cart-count]").forEach((badge) => {
    badge.textContent = count;
    badge.classList.toggle("hidden", count === 0);
  });
}

function showCartToast(message) {
  const toast = document.getElementById("cartToast");
  const msgEl = document.getElementById("cartToastMsg");
  if (!toast || !msgEl) return;
  msgEl.textContent = message;
  toast.classList.remove("translate-y-4", "opacity-0");
  clearTimeout(showCartToast.timeout);
  showCartToast.timeout = setTimeout(() => {
    toast.classList.add("translate-y-4", "opacity-0");
  }, 2200);
}

function formatBRL(value) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

document.addEventListener("DOMContentLoaded", () => {
  renderCart();
  updateCartBadge();
});
