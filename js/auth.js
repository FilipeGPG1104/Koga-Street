import {
  signUp,
  signIn,
  signOut,
  getCurrentUser,
  getCurrentProfile,
} from "../supabaseClient.js";

export function openAuth(tab = "login") {
  const modal = document.getElementById("authModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  switchAuthTab(tab);
}

export function closeAuth() {
  const modal = document.getElementById("authModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

export function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("loginForm").classList.toggle("hidden", !isLogin);
  document.getElementById("registerForm").classList.toggle("hidden", isLogin);
  document.getElementById("tabLogin").classList.toggle("border-[var(--accent)]", isLogin);
  document.getElementById("tabLogin").classList.toggle("border-transparent", !isLogin);
  document.getElementById("tabLogin").classList.toggle("text-white/40", !isLogin);
  document.getElementById("tabRegister").classList.toggle("border-[var(--accent)]", !isLogin);
  document.getElementById("tabRegister").classList.toggle("border-transparent", isLogin);
  document.getElementById("tabRegister").classList.toggle("text-white/40", isLogin);
}

export async function handleAuthSubmit(e, kind) {
  e.preventDefault();

  const form = e.target;
  const submitBtn = form.querySelector("button[type=submit]");
  submitBtn.disabled = true;

  try {
    if (kind === "login") {
      const { error } = await signIn(
        form.email.value.trim(),
        form.password.value
      );
      if (error) throw error;
      closeAuth();
    } else {
      const { data, error } = await signUp(
        form.email.value.trim(),
        form.password.value,
        form.name.value.trim()
      );
      if (error) throw error;

      if (!data.session) {
        alert("Conta criada! Verifique seu e-mail para confirmar a conta antes de entrar.");
        switchAuthTab("login");
      } else {
        closeAuth();
      }
      form.reset();
    }

    await refreshAuthUI();
  } catch (err) {
    alert(err.message || "Não foi possível concluir a operação.");
  } finally {
    submitBtn.disabled = false;
  }

  return false;
}

export async function logout() {
  const { error } = await signOut();
  if (error) console.error("Erro ao sair:", error);
  await refreshAuthUI();
}

export async function refreshAuthUI() {
  const desktopSlot = document.getElementById("authSlotDesktop");
  if (!desktopSlot) return;

  const user = await getCurrentUser();

  if (user) {
    const profile = await getCurrentProfile();
    const name =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "cliente";

    desktopSlot.innerHTML = `
      <span class="text-sm text-white/60 hidden sm:inline">Olá, ${escapeHtml(name)}</span>
      <button id="logoutBtn" class="px-5 py-2 rounded-full border border-white/20 text-sm font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors">SAIR</button>`;
    document.getElementById("logoutBtn").addEventListener("click", logout);
    return;
  }

  desktopSlot.innerHTML = `
    <button id="loginBtn" class="px-5 py-2 rounded-full bg-white text-[#0a0a0a] text-sm font-bold hover:bg-[var(--accent)] transition-colors">ENTRAR</button>`;
  document.getElementById("loginBtn").addEventListener("click", () => openAuth("login"));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[char]));
}
