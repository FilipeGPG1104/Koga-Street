import { getProducts } from "../supabaseClient.js";
import { addToCart, openCart } from "./cart.js";

let productsCache = [];

export async function loadProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  grid.innerHTML = renderSkeletons(6);

  try {
    const { data, error } = await getProducts();
    if (error) throw error;
    productsCache = Array.isArray(data) ? data : [];
    renderProducts(productsCache);
  } catch (err) {
    console.error("Erro ao carregar produtos:", err);
    grid.innerHTML = `
      <div class="col-span-full text-center text-white/40 text-sm py-10">
        Não foi possível carregar os produtos agora.
      </div>`;
  }
}

function renderSkeletons(count) {
  return Array.from({ length: count })
    .map(() => `<div class="skeleton aspect-[4/5] rounded-2xl border border-white/10"></div>`)
    .join("");
}

function renderProducts(products) {
  const grid = document.getElementById("productsGrid");

  if (!products.length) {
    grid.innerHTML = `<div class="col-span-full text-center text-white/40 text-sm py-10">Nenhum produto cadastrado ainda.</div>`;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const price = Number(p.price);
    const formattedPrice = Number.isFinite(price)
      ? price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
      : p.price ?? "";

    const image = escapeHtml(p.image_url || "assets/img/koga-logo.png");
    const name = escapeHtml(p.name || "");
    const tag = escapeHtml(p.tag || "");
    const sizes = Array.isArray(p.sizes) ? p.sizes : [];

    return `
      <article class="product-card group relative bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden hover:border-white/25 transition-all duration-300 cursor-pointer" data-product-id="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="Ver ${name}">
        <div class="aspect-[4/5] overflow-hidden bg-white/[0.02]">
          <img src="${image}" alt="${name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
        </div>
        <div class="p-5">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h3 class="font-display text-lg uppercase leading-tight">${name}</h3>
              <p class="text-white/40 text-xs mt-1">${tag}</p>
            </div>
            <span class="font-display text-[var(--accent)] text-lg whitespace-nowrap">${formattedPrice}</span>
          </div>
          <div class="flex items-center justify-between mt-4 gap-3">
            <div class="flex gap-1 flex-wrap">
              ${sizes.map((s) => `<span class="text-[10px] border border-white/20 rounded px-2 py-1">${escapeHtml(s)}</span>`).join("")}
            </div>
            <span class="text-[10px] uppercase tracking-wider text-white/40">Ver peça</span>
          </div>
        </div>
      </article>`;
  }).join("");

  grid.querySelectorAll(".product-card").forEach((card) => {
    const open = () => openProductDetail(card.dataset.productId);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });
}

export function openProductDetail(productId) {
  const product = productsCache.find((item) => item.id === productId);
  if (!product) return;

  const modal = document.getElementById("productModal");
  const body = document.getElementById("productModalBody");
  if (!modal || !body) return;

  const price = Number(product.price);
  const formattedPrice = Number.isFinite(price)
    ? price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : product.price ?? "";
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  const image = escapeHtml(product.image_url || "assets/img/koga-logo.png");

  body.innerHTML = `
    <div class="grid md:grid-cols-2 gap-8 items-stretch">
      <div class="rounded-2xl overflow-hidden bg-white/[0.03] border border-white/10 min-h-[360px] md:min-h-[520px]">
        <img src="${image}" alt="${escapeHtml(product.name)}" class="w-full h-full object-cover" />
      </div>
      <div class="flex flex-col justify-between py-2">
        <div>
          <span class="text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">Koga Street</span>
          <h2 class="font-display text-4xl sm:text-5xl uppercase mt-2 leading-none">${escapeHtml(product.name)}</h2>
          <p class="text-white/50 text-sm mt-4">${escapeHtml(product.tag || "Peça exclusiva Koga Street.")}</p>
          <div class="font-display text-2xl text-[var(--accent)] mt-6">${formattedPrice}</div>

          <div class="mt-7">
            <label class="block text-xs uppercase tracking-widest text-white/40 mb-3">Tamanho</label>
            <div id="productSizePicker" class="flex flex-wrap gap-2">
              ${sizes.length ? sizes.map((size, index) => `
                <button type="button" data-size="${escapeHtml(size)}" class="size-option px-4 py-2 rounded-full border ${index === 0 ? "border-[var(--accent)] bg-[var(--accent)] text-[#0a0a0a]" : "border-white/15 text-white"} text-xs font-bold transition">${escapeHtml(size)}</button>
              `).join("") : `<span class="text-sm text-white/40">Tamanho único</span>`}
            </div>
          </div>

          <div class="mt-6 flex items-center gap-3">
            <label class="text-xs uppercase tracking-widest text-white/40" for="productQuantity">Quantidade</label>
            <div class="flex items-center border border-white/15 rounded-full overflow-hidden">
              <button type="button" id="quantityMinus" class="w-9 h-9 hover:bg-white/10">−</button>
              <input id="productQuantity" type="number" min="1" max="20" value="1" class="w-12 h-9 text-center bg-transparent border-x border-white/10 text-sm" />
              <button type="button" id="quantityPlus" class="w-9 h-9 hover:bg-white/10">+</button>
            </div>
          </div>
        </div>

        <div class="mt-8 space-y-3">
          <button type="button" id="addProductToCart" class="w-full py-3.5 rounded-full bg-[var(--accent)] text-[#0a0a0a] font-display uppercase text-sm hover:brightness-110 transition">Adicionar ao carrinho</button>
          <button type="button" id="buyProductNow" class="w-full py-3.5 rounded-full border border-white/15 text-white font-display uppercase text-sm hover:border-white/40 transition">Comprar agora</button>
        </div>
      </div>
    </div>`;

  let selectedSize = sizes[0] || "Único";
  body.querySelectorAll(".size-option").forEach((button) => {
    button.addEventListener("click", () => {
      selectedSize = button.dataset.size;
      body.querySelectorAll(".size-option").forEach((item) => {
        item.classList.remove("border-[var(--accent)]", "bg-[var(--accent)]", "text-[#0a0a0a]");
        item.classList.add("border-white/15", "text-white");
      });
      button.classList.remove("border-white/15", "text-white");
      button.classList.add("border-[var(--accent)]", "bg-[var(--accent)]", "text-[#0a0a0a]");
    });
  });

  const quantityInput = body.querySelector("#productQuantity");
  body.querySelector("#quantityMinus")?.addEventListener("click", () => {
    quantityInput.value = Math.max(1, Number(quantityInput.value || 1) - 1);
  });
  body.querySelector("#quantityPlus")?.addEventListener("click", () => {
    quantityInput.value = Math.min(20, Number(quantityInput.value || 1) + 1);
  });

  const add = (goToCart = false) => {
    const quantity = Math.min(20, Math.max(1, Number(quantityInput.value || 1)));
    addToCart({ ...product, selectedSize }, quantity);
    closeProductDetail();
    if (goToCart) openCart();
  };

  body.querySelector("#addProductToCart").addEventListener("click", () => add(false));
  body.querySelector("#buyProductNow").addEventListener("click", () => add(true));

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.classList.add("overflow-hidden");
}

export function closeProductDetail() {
  const modal = document.getElementById("productModal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  document.body.classList.remove("overflow-hidden");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}
