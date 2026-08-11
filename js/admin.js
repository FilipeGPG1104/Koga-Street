import {
  supabase,
  getCurrentProfile,
  getCurrentUser,
  signIn,
  signOut,
  updateProduct,
  deleteProduct,
  getAllOrders,
  updateOrderStatus,
  getAllFeedbacks,
  updateFeedback,
  deleteFeedback,
} from "../supabaseClient.js";

let products = [];
let currentSection = "products";

async function handleAdminLogin(e) {
  e.preventDefault();
  const form = e.target;
  const errorEl = document.getElementById("adminLoginError");
  errorEl.classList.add("hidden");

  try {
    const { error } = await signIn(form.email.value.trim(), form.password.value);
    if (error) throw error;
    await checkAdminAccess();
  } catch (err) {
    errorEl.textContent = err.message || "Não foi possível entrar.";
    errorEl.classList.remove("hidden");
  }
  return false;
}

async function checkAdminAccess() {
  const profile = await getCurrentProfile();
  if (profile?.is_admin === true) {
    showAdminPanel();
    return;
  }

  const errorEl = document.getElementById("adminLoginError");
  errorEl.textContent = "Essa conta não tem acesso de administrador.";
  errorEl.classList.remove("hidden");
}

async function showAdminPanel() {
  document.getElementById("adminGate").classList.add("hidden");
  document.getElementById("adminContent").classList.remove("hidden");

  const user = await getCurrentUser();
  document.getElementById("adminUserLabel").textContent = user?.email || "";
  await refreshStats();
  await loadProductsAdmin();

  if (window.lucide) window.lucide.createIcons();
}

async function refreshStats() {
  const [{ count: totalProducts }, { count: totalFeedback }, { count: totalOrders }] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("feedbacks").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }),
  ]);
  document.getElementById("statProducts").textContent = totalProducts ?? "0";
  document.getElementById("statFeedback").textContent = totalFeedback ?? "0";
  document.getElementById("statOrders").textContent = totalOrders ?? "0";
}

async function loadProductsAdmin() {
  const table = document.getElementById("adminProductsTable");
  table.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-white/40">Carregando...</td></tr>`;

  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
  if (error) {
    table.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-[var(--accent)]">${escapeHtml(error.message)}</td></tr>`;
    return;
  }
  products = data || [];

  table.innerHTML = products.map((p) => `
    <tr class="hover:bg-white/[0.02]">
      <td class="p-4"><div class="flex items-center gap-3 min-w-[220px]"><img src="${escapeHtml(p.image_url || "assets/img/koga-logo.png")}" class="w-12 h-14 rounded-lg object-cover bg-white/5" /><div><div class="font-semibold">${escapeHtml(p.name)}</div><div class="text-[11px] text-white/35">${escapeHtml(p.tag || "")}</div></div></div></td>
      <td class="p-4 whitespace-nowrap">${formatBRL(p.price)}</td>
      <td class="p-4 text-white/50">${(p.sizes || []).map(escapeHtml).join(", ") || "Único"}</td>
      <td class="p-4"><span class="px-2.5 py-1 rounded-full text-[10px] uppercase ${p.active ? "bg-emerald-400/10 text-emerald-300" : "bg-white/10 text-white/40"}">${p.active ? "Ativo" : "Oculto"}</span></td>
      <td class="p-4 text-right whitespace-nowrap"><button onclick="editProduct('${escapeHtml(p.id)}')" class="icon-action mr-1" title="Editar"><i data-lucide="pencil" class="w-4 h-4"></i></button><button onclick="removeProduct('${escapeHtml(p.id)}')" class="icon-action danger" title="Excluir"><i data-lucide="trash-2" class="w-4 h-4"></i></button></td>
    </tr>`).join("") || `<tr><td colspan="5" class="p-8 text-center text-white/40">Nenhum produto cadastrado.</td></tr>`;

  if (window.lucide) window.lucide.createIcons();
}

function openProductEditor(product = null) {
  const modal = document.getElementById("productEditorModal");
  const form = document.getElementById("productEditorForm");
  const title = document.getElementById("productEditorTitle");
  const error = document.getElementById("productEditorError");
  error.classList.add("hidden");
  form.reset();

  if (product) {
    title.textContent = "Editar produto";
    form.id.value = product.id;
    form.name.value = product.name || "";
    form.price.value = product.price ?? "";
    form.sizes.value = (product.sizes || []).join(", ");
    form.image_url.value = product.image_url || "";
    form.tag.value = product.tag || "";
    form.active.checked = product.active !== false;
  } else {
    title.textContent = "Adicionar produto";
    form.id.value = "";
    form.active.checked = true;
  }

  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeProductEditor() {
  const modal = document.getElementById("productEditorModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

async function saveProduct(e) {
  e.preventDefault();
  const form = e.target;
  const errorEl = document.getElementById("productEditorError");
  errorEl.classList.add("hidden");

  const payload = {
    name: form.name.value.trim(),
    price: Number(form.price.value),
    sizes: form.sizes.value.split(",").map((value) => value.trim()).filter(Boolean),
    image_url: form.image_url.value.trim() || null,
    tag: form.tag.value.trim() || null,
    active: form.active.checked,
  };

  if (!payload.name || !Number.isFinite(payload.price) || payload.price < 0) {
    errorEl.textContent = "Preencha nome e preço corretamente.";
    errorEl.classList.remove("hidden");
    return false;
  }

  try {
    const result = form.id.value
      ? await updateProduct(form.id.value, payload)
      : await supabase.from("products").insert(payload).select().single();
    if (result.error) throw result.error;
    closeProductEditor();
    await loadProductsAdmin();
    await refreshStats();
  } catch (error) {
    errorEl.textContent = error.message || "Não foi possível salvar o produto.";
    errorEl.classList.remove("hidden");
  }
  return false;
}

function editProduct(id) {
  const product = products.find((item) => item.id === id);
  if (product) openProductEditor(product);
}

async function removeProduct(id) {
  const product = products.find((item) => item.id === id);
  if (!product || !confirm(`Excluir "${product.name}"? Esta ação não pode ser desfeita.`)) return;
  const { error } = await deleteProduct(id);
  if (error) {
    alert(error.message || "Não foi possível excluir o produto.");
    return;
  }
  await loadProductsAdmin();
  await refreshStats();
}

async function loadOrders() {
  const table = document.getElementById("adminOrdersTable");
  table.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-white/40">Carregando...</td></tr>`;
  const { data, error } = await getAllOrders();
  if (error) {
    table.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-[var(--accent)]">${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  table.innerHTML = (data || []).map((order) => `
    <tr class="hover:bg-white/[0.02]">
      <td class="p-4 whitespace-nowrap text-white/50">${formatDate(order.created_at)}</td>
      <td class="p-4"><div class="font-semibold">${escapeHtml(order.products?.name || "Produto removido")}</div><div class="text-[10px] text-white/30">${escapeHtml(order.user_id || "")}</div></td>
      <td class="p-4">${escapeHtml(order.size || "Único")}</td>
      <td class="p-4">${order.quantity || 1}</td>
      <td class="p-4 whitespace-nowrap">${formatBRL(order.total)}</td>
      <td class="p-4"><select onchange="changeOrderStatus('${escapeHtml(order.id)}', this.value)" class="admin-select"><option value="pending" ${order.status === "pending" ? "selected" : ""}>Pendente</option><option value="paid" ${order.status === "paid" ? "selected" : ""}>Pago</option><option value="shipped" ${order.status === "shipped" ? "selected" : ""}>Enviado</option><option value="canceled" ${order.status === "canceled" ? "selected" : ""}>Cancelado</option></select></td>
    </tr>`).join("") || `<tr><td colspan="6" class="p-8 text-center text-white/40">Nenhum pedido ainda.</td></tr>`;
}

async function changeOrderStatus(id, status) {
  const { error } = await updateOrderStatus(id, status);
  if (error) alert(error.message || "Não foi possível atualizar o pedido.");
  else await refreshStats();
}

async function loadFeedbackAdmin() {
  const list = document.getElementById("adminFeedbackList");
  list.innerHTML = `<div class="glass p-6 text-white/40">Carregando...</div>`;
  const { data, error } = await getAllFeedbacks();
  if (error) {
    list.innerHTML = `<div class="glass p-6 text-[var(--accent)]">${escapeHtml(error.message)}</div>`;
    return;
  }

  list.innerHTML = (data || []).map((item) => `
    <article class="glass p-5">
      <div class="flex items-start justify-between gap-4">
        <div><h3 class="font-semibold">${escapeHtml(item.name)}</h3><div class="text-[var(--accent)] text-sm mt-1">${"★".repeat(Number(item.rating))}<span class="text-white/15">${"★".repeat(5 - Number(item.rating))}</span></div></div>
        <span class="text-[10px] uppercase tracking-wider ${item.approved ? "text-emerald-300" : "text-white/30"}">${item.approved ? "Publicado" : "Oculto"}</span>
      </div>
      <p class="text-sm text-white/55 leading-relaxed mt-4">${escapeHtml(item.text)}</p>
      <div class="flex justify-end gap-2 mt-5">
        <button onclick="toggleFeedback('${escapeHtml(item.id)}', ${!item.approved})" class="px-3 py-2 rounded-full border border-white/15 text-[10px] uppercase hover:border-[var(--accent)]">${item.approved ? "Ocultar" : "Publicar"}</button>
        <button onclick="removeFeedback('${escapeHtml(item.id)}')" class="px-3 py-2 rounded-full border border-white/15 text-[10px] uppercase text-white/50 hover:text-[var(--accent)]">Excluir</button>
      </div>
    </article>`).join("") || `<div class="glass p-8 text-center text-white/40">Nenhuma avaliação encontrada.</div>`;
}

async function toggleFeedback(id, approved) {
  const { error } = await updateFeedback(id, { approved });
  if (error) alert(error.message || "Não foi possível atualizar a avaliação.");
  else { await loadFeedbackAdmin(); await refreshStats(); }
}

async function removeFeedback(id) {
  if (!confirm("Excluir esta avaliação?")) return;
  const { error } = await deleteFeedback(id);
  if (error) alert(error.message || "Não foi possível excluir a avaliação.");
  else { await loadFeedbackAdmin(); await refreshStats(); }
}

function switchAdminSection(section) {
  currentSection = section;
  document.querySelectorAll(".admin-section").forEach((el) => el.classList.add("hidden"));
  document.getElementById(`section${capitalize(section)}`).classList.remove("hidden");
  document.querySelectorAll(".admin-nav[data-section]").forEach((button) => button.classList.toggle("active", button.dataset.section === section));
  document.getElementById("adminPageTitle").textContent = { products: "Produtos", orders: "Pedidos", feedback: "Avaliações" }[section];
  closeAdminSidebarOnMobile();
  if (section === "orders") loadOrders();
  if (section === "feedback") loadFeedbackAdmin();
}

function toggleAdminSidebar() {
  const sidebar = document.getElementById("adminSidebar");
  const overlay = document.getElementById("adminOverlay");
  sidebar.classList.toggle("-translate-x-full");
  overlay.classList.toggle("hidden");
}

function closeAdminSidebarOnMobile() {
  if (window.innerWidth >= 1024) return;
  document.getElementById("adminSidebar")?.classList.add("-translate-x-full");
  document.getElementById("adminOverlay")?.classList.add("hidden");
}

async function logoutAdmin() {
  await signOut();
  document.getElementById("adminContent").classList.add("hidden");
  document.getElementById("adminGate").classList.remove("hidden");
  document.getElementById("adminLoginForm")?.reset();
}

function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }
function formatBRL(value) { return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
function formatDate(value) { return value ? new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—"; }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char])); }

Object.assign(window, {
  handleAdminLogin,
  logoutAdmin,
  switchAdminSection,
  toggleAdminSidebar,
  openProductEditor,
  closeProductEditor,
  saveProduct,
  editProduct,
  removeProduct,
  loadOrders,
  changeOrderStatus,
  loadFeedbackAdmin,
  toggleFeedback,
  removeFeedback,
});

document.addEventListener("DOMContentLoaded", checkAdminAccess);
