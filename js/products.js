import { getProducts } from "../supabaseClient.js";

export async function loadProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  grid.innerHTML = renderSkeletons(6);

  try {
    const { data, error } = await getProducts();
    if (error) throw error;
    renderProducts(Array.isArray(data) ? data : []);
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
    const description = escapeHtml(p.tag || "");
    const sizes = Array.isArray(p.sizes) ? p.sizes : [];

    return `
      <div class="group relative bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden hover:border-white/25 transition-colors">
        <div class="aspect-[4/5] overflow-hidden">
          <img src="${image}" alt="${name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
        </div>
        <div class="p-5">
          <h3 class="font-display text-lg uppercase leading-tight">${name}</h3>
          <p class="text-white/40 text-xs mt-1">${description}</p>
          <div class="flex items-center justify-between mt-4 gap-3">
            <span class="font-display text-[var(--accent)] text-lg">${formattedPrice}</span>
            <div class="flex gap-1 flex-wrap justify-end">
              ${sizes.map((s) => `<span class="text-[10px] border border-white/20 rounded px-2 py-1">${escapeHtml(s)}</span>`).join("")}
            </div>
          </div>
          <button type="button" class="mt-4 w-full py-2.5 rounded-full bg-white text-[#0a0a0a] text-xs font-display uppercase hover:bg-[var(--accent)] transition">
            Comprar via Pix
          </button>
        </div>
      </div>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}
