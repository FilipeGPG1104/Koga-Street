import { supabase, getCurrentProfile, signIn, signOut } from "../supabaseClient.js";

async function handleAdminLogin(e) {
  e.preventDefault();

  const form = e.target;
  const errorEl = document.getElementById("adminLoginError");
  errorEl.classList.add("hidden");

  try {
    const { error } = await signIn(
      form.email.value.trim(),
      form.password.value
    );
    if (error) throw error;

    await checkAdminAccess();
  } catch (err) {
    errorEl.textContent = err.message || "Não foi possível entrar.";
    errorEl.classList.remove("hidden");
  }

  return false;
}

async function checkAdminAccess() {
  try {
    const profile = await getCurrentProfile();

    if (profile?.is_admin === true) {
      showAdminPanel();
      return;
    }

    const errorEl = document.getElementById("adminLoginError");
    errorEl.textContent = "Essa conta não tem acesso de administrador.";
    errorEl.classList.remove("hidden");
  } catch (_) {
    // Mantém a tela de login.
  }
}

async function showAdminPanel() {
  document.getElementById("adminGate").classList.add("hidden");
  document.getElementById("adminContent").classList.remove("hidden");

  const { count: totalProducts } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true });

  const { count: totalFeedback } = await supabase
    .from("feedbacks")
    .select("*", { count: "exact", head: true });

  const { count: totalOrders } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true });

  document.getElementById("statProducts").textContent = totalProducts ?? "0";
  document.getElementById("statFeedback").textContent = totalFeedback ?? "0";
  document.getElementById("statOrders").textContent = totalOrders ?? "0";

  const { data: products, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }

  document.getElementById("adminProductsTable").innerHTML = (products || [])
    .map((p) => `
      <tr>
        <td class="py-2 pr-4">${escapeHtml(p.name)}</td>
        <td class="py-2 pr-4">R$ ${Number(p.price).toFixed(2).replace(".", ",")}</td>
        <td class="py-2 pr-4">${(p.sizes || []).map(escapeHtml).join(", ")}</td>
      </tr>
    `)
    .join("");
}

async function logoutAdmin() {
  await signOut();
  document.getElementById("adminContent").classList.add("hidden");
  document.getElementById("adminGate").classList.remove("hidden");
  document.getElementById("adminLoginForm").reset();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

Object.assign(window, { handleAdminLogin, logoutAdmin });

document.addEventListener("DOMContentLoaded", checkAdminAccess);
