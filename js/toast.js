/**
 * Sistema de Notificações Toast Modernas
 * Tipos disponíveis: 'success', 'error', 'warning', 'info'
 */
function showToast(message, type = "success", duration = 3500) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;

  let iconSymbol = "✔";
  if (type === "error") iconSymbol = "✖";
  if (type === "warning") iconSymbol = "⚠";
  if (type === "info") iconSymbol = "ℹ";

  toast.innerHTML = `
    <span class="toast-icon">${iconSymbol}</span>
    <div class="toast-message">${message}</div>
  `;

  container.appendChild(toast);

  const removeToast = () => {
    toast.classList.add("hiding");
    setTimeout(() => {
      if (toast.parentElement) {
        toast.parentElement.removeChild(toast);
      }
    }, 250);
  };

  const timer = setTimeout(removeToast, duration);

  toast.addEventListener("click", () => {
    clearTimeout(timer);
    removeToast();
  });
}
