import { loadProducts, closeProductDetail } from "./products.js";
import { loadFeedback, renderStarPicker, handleFeedbackSubmit } from "./feedback.js";
import { openAuth, closeAuth, switchAuthTab, handleAuthSubmit, refreshAuthUI } from "./auth.js";
import { openCart, closeCart, checkoutCart, updateCartBadge } from "./cart.js";
import { SITE_CONFIG } from "./config.js";

export function toggleMobileMenu() {
  const menu = document.getElementById("mobileMenu");
  if (!menu) return;
  menu.classList.toggle("hidden");
  menu.classList.toggle("flex");
}

function bindInlineCompatibility() {
  Object.assign(window, {
    toggleMobileMenu,
    openAuth,
    closeAuth,
    switchAuthTab,
    handleAuthSubmit,
    handleFeedbackSubmit,
    openCart,
    closeCart,
    checkoutCart,
    closeProductDetail,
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
  updateCartBadge();
  if (window.lucide) window.lucide.createIcons();

  window.addEventListener("koga:open-auth", (event) => openAuth(event.detail?.tab || "login"));

  await Promise.all([
    loadProducts(),
    loadFeedback(),
    refreshAuthUI(),
  ]);

  renderStarPicker();
});
