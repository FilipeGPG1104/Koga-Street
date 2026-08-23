import { getProducts } from "../supabaseClient.js";
import { addToCart, openCart } from "./cart.js";

let productsCache = [];

export async function loadProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  grid.innerHTML = renderSkeletons(8);

  try {
    const { data, error } = await getProducts();
    if (error) throw error;
    productsCache = Array.isArray(data) ? data : [];
    renderProducts(productsCache);
  } catch (err) {
    console.error("Erro ao carregar produtos:", err);
    grid.innerHTML = `
      <div class="col-span-full text-center text-[var(--text-muted)] text-sm py-10 font-light">
        Não foi possível carregar as joias neste momento.
      </div>`;
  }
}

function renderSkeletons(count) {
  return Array.from({ length: count })
    .map(() => `<div class="skeleton aspect-[4/5] rounded-sm border-subtle"></div>`)
    .join("");
}

function renderProducts(products) {
  const grid = document.getElementById("productsGrid");

  if (!products.length) {
    grid.innerHTML = `<div class="col-span-full text-center text-[var(--text-muted)] text-sm py-10 font-light">Nenhuma joia cadastrada no momento.</div>`;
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

    return `
      <article class="product-card group flex flex-col bg-[var(--bg-alt)] border-subtle rounded-sm overflow-hidden cursor-pointer" data-product-id="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="Ver ${name}">
        <div class="aspect-[4/5] overflow-hidden bg-[var(--bg)] relative">
          <img src="${image}" alt="${name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" loading="lazy" />
          <div class="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        </div>
        <div class="p-6 flex flex-col flex-1">
          <div class="flex-1">
            <p class="text-[var(--text-muted)] text-xs tracking-widest uppercase mb-2 font-light">${tag}</p>
            <h3 class="font-display text-lg text-[var(--text-main)] leading-snug mb-3">${name}</h3>
          </div>
          <div class="flex items-end justify-between mt-4">
            <span class="text-[var(--text-main)] font-medium">${formattedPrice}</span>
            <span class="text-[10px] uppercase tracking-widest text-[var(--accent)] font-bold group-hover:underline underline-offset-4">Ver Detalhes</span>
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
    <div class="md:w-1/2 bg-[var(--bg)]">
      <img src="${image}" alt="${escapeHtml(product.name)}" class="w-full h-full object-cover" />
    </div>
    <div class="md:w-1/2 p-8 sm:p-12 flex flex-col justify-center">
      <div>
        <span class="text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">Coleção Exclusiva</span>
        <h2 class="font-display text-3xl sm:text-4xl mt-3 mb-2 leading-tight text-[var(--text-main)]">${escapeHtml(product.name)}</h2>
        <p class="text-[var(--text-muted)] text-sm font-light leading-relaxed mb-6">${escapeHtml(product.tag || "Peça exclusiva com design autoral, desenvolvida com o mais alto padrão de qualidade.")}</p>
        <div class="text-2xl text-[var(--text-main)] font-medium mb-8">${formattedPrice}</div>

        <div class="mb-8">
          <label class="block text-xs uppercase tracking-widest text-[var(--text-muted)] mb-3">Especificação / Tamanho</label>
          <div id="productSizePicker" class="flex flex-wrap gap-3">
            ${sizes.length ? sizes.map((size, index) => `
              <button type="button" data-size="${escapeHtml(size)}" class="size-option px-5 py-2.5 rounded-sm border ${index === 0 ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-subtle text-[var(--text-main)] hover:border-[var(--accent)]/50"} text-xs transition-colors">${escapeHtml(size)}</button>
            `).join("") : `<span class="text-sm text-[var(--text-muted)] font-light">Tamanho Único Padrão</span>`}
          </div>
        </div>

        <div class="mb-10 flex items-center gap-4">
          <label class="text-xs uppercase tracking-widest text-[var(--text-muted)]" for="productQuantity">Quantidade</label>
          <div class="flex items-center border-subtle rounded-sm overflow-hidden bg-[var(--bg)]">
            <button type="button" id="quantityMinus" class="w-10 h-10 hover:bg-[var(--border-light)] transition-colors text-[var(--text-main)]">−</button>
            <input id="productQuantity" type="number" min="1" max="10" value="1" class="w-12 h-10 text-center bg-transparent border-x border-subtle text-sm text-[var(--text-main)] focus:outline-none" />
            <button type="button" id="quantityPlus" class="w-10 h-10 hover:bg-[var(--border-light)] transition-colors text-[var(--text-main)]">+</button>
          </div>
        </div>
      </div>

      <div class="space-y-4 mt-auto">
        <button type="button" id="addProductToCart" class="btn-primary w-full py-4 rounded-sm font-display uppercase tracking-widest text-sm shadow-md shadow-[var(--accent)]/10">Adicionar à Sacola</button>
        <button type="button" id="buyProductNow" class="btn-outline w-full py-4 rounded-sm font-display uppercase tracking-widest text-sm bg-[var(--bg-alt)]">Comprar Agora</button>
      </div>
    </div>`;

  let selectedSize = sizes[0] || "Único";
  body.querySelectorAll(".size-option").forEach((button) => {
    button.addEventListener("click", () => {
      selectedSize = button.dataset.size;
      body.querySelectorAll(".size-option").forEach((item) => {
        item.classList.remove("border-[var(--accent)]", "bg-[var(--accent)]", "text-white");
        item.classList.add("border-subtle", "text-[var(--text-main)]");
      });
      button.classList.remove("border-subtle", "text-[var(--text-main)]");
      button.classList.add("border-[var(--accent)]", "bg-[var(--accent)]", "text-white");
    });
  });

  const quantityInput = body.querySelector("#productQuantity");
  body.querySelector("#quantityMinus")?.addEventListener("click", () => {
    quantityInput.value = Math.max(1, Number(quantityInput.value || 1) - 1);
  });
  body.querySelector("#quantityPlus")?.addEventListener("click", () => {
    quantityInput.value = Math.min(10, Number(quantityInput.value || 1) + 1);
  });

  const add = (goToCart = false) => {
    const quantity = Math.min(10, Math.max(1, Number(quantityInput.value || 1)));
    addToCart({ ...product, selectedSize }, quantity);
    closeProductDetail();
    if (goToCart) openCart();
  };

  body.querySelector("#addProductToCart").addEventListener("click", () => add(false));
  body.querySelector("#buyProductNow").addEventListener("click", () => add(true));

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  // Opcional: Fade in sutil
  setTimeout(() => { modal.style.opacity = '1'; }, 10);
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
