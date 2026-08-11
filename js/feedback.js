import {
  getCurrentUser,
  getFeedbacks,
  submitFeedback,
} from "../supabaseClient.js";

let selectedRating = 5;

export async function loadFeedback() {
  const list = document.getElementById("feedbackList");
  if (!list) return;

  list.innerHTML = `<div class="skeleton h-24 rounded-2xl"></div><div class="skeleton h-24 rounded-2xl"></div><div class="skeleton h-24 rounded-2xl"></div>`;

  try {
    const { data, error } = await getFeedbacks();
    if (error) throw error;
    renderFeedback(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error("Erro ao carregar avaliações:", err);
    list.innerHTML = `<div class="text-white/40 text-sm py-6">Não foi possível carregar as avaliações agora.</div>`;
  }
}

function starRow(rating) {
  return Array.from({ length: 5 })
    .map((_, i) =>
      `<span aria-hidden="true" class="${i < rating ? "text-[var(--accent)]" : "text-white/20"}">★</span>`
    )
    .join("");
}

function renderFeedback(feedbacks) {
  const list = document.getElementById("feedbackList");

  if (!feedbacks.length) {
    list.innerHTML = `<div class="text-white/40 text-sm py-6">Ainda não há avaliações. Seja o primeiro a avaliar!</div>`;
    return;
  }

  list.innerHTML = feedbacks.map((f) => `
    <div class="glass p-5">
      <div class="flex items-center justify-between mb-2 gap-4">
        <span class="font-semibold text-sm">${escapeHtml(f.name)}</span>
        <div class="flex gap-0.5" aria-label="${Number(f.rating) || 0} estrelas">${starRow(Number(f.rating) || 0)}</div>
      </div>
      <p class="text-white/60 text-sm">${escapeHtml(f.text)}</p>
    </div>
  `).join("");
}

export function renderStarPicker() {
  const el = document.getElementById("starPicker");
  if (!el) return;

  el.innerHTML = Array.from({ length: 5 }).map((_, i) => `
    <button type="button" data-rating="${i + 1}" aria-label="${i + 1} estrelas"
      class="${i < selectedRating ? "text-[var(--accent)]" : "text-white/20"} text-2xl leading-none">
      ★
    </button>
  `).join("");

  el.querySelectorAll("[data-rating]").forEach((button) => {
    button.addEventListener("click", () => setRating(Number(button.dataset.rating)));
  });
}

function setRating(n) {
  selectedRating = n;
  renderStarPicker();
}

export async function handleFeedbackSubmit(e) {
  e.preventDefault();

  const user = await getCurrentUser();
  if (!user) {
    alert("Entre na sua conta para enviar uma avaliação.");
    return false;
  }

  const form = e.target;
  const submitBtn = form.querySelector("button[type=submit]");
  const name = form.name.value.trim();
  const message = form.message.value.trim();

  if (!name || !message) return false;

  submitBtn.disabled = true;
  submitBtn.textContent = "Enviando...";

  try {
    const { error } = await submitFeedback({
      user_id: user.id,
      name,
      rating: selectedRating,
      text: message,
    });

    if (error) throw error;

    form.reset();
    selectedRating = 5;
    renderStarPicker();
    await loadFeedback();
  } catch (err) {
    alert(err.message || "Não foi possível enviar sua avaliação agora.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Enviar avaliação";
  }

  return false;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}
