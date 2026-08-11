import { loadProducts } from "./products.js";
import { loadFeedback, renderStarPicker, handleFeedbackSubmit } from "./feedback.js";
import { openAuth, closeAuth, switchAuthTab, handleAuthSubmit, refreshAuthUI } from "./auth.js";
import { SITE_CONFIG } from "./config.js";

export function toggleMobileMenu() {
  const menu = document.getElementById("mobileMenu");
  if (!menu) return;
  menu.classList.toggle("hidden");
  menu.classList.toggle("flex");
}

function bindInlineCompatibility() {
  // Keeps the existing HTML simple while using ES modules.
  Object.assign(window, {
    toggleMobileMenu,
    openAuth,
    closeAuth,
    switchAuthTab,
    handleAuthSubmit,
    handleFeedbackSubmit,
  });
}

function fixInstagramLinks() {
  document.querySelectorAll('a[href*="instagram.com/koga.street"]').forEach((link) => {
    link.href = SITE_CONFIG.instagramUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  bindInlineCompatibility();
  fixInstagramLinks();
  if (window.lucide) window.lucide.createIcons();

  await Promise.all([
    loadProducts(),
    loadFeedback(),
    refreshAuthUI(),
  ]);

  renderStarPicker();
});
