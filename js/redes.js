/* ==========================================================================
   CARREGAMENTO DINÂMICO DE REDES SOCIAIS (GARIMPO FIT)
   ========================================================================== */
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const resposta = await fetch("data/redes.json");
    if (!resposta.ok) return;
    const dados = await resposta.json();

    // Função para atualizar os links com base na chave (youtube, instagram, facebook, whatsapp)
    const atualizarRede = (chave, seletor) => {
      if (!dados[chave] || !dados[chave].url) return;
      const url = dados[chave].url;

      document.querySelectorAll(seletor).forEach((el) => {
        el.href = url;
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      });
    };

    // Mapeia e atualiza todas as ocorrências na fita de destaque e nas modais
    atualizarRede(
      "youtube",
      '.rede-btn.youtube, a.modal-rede-btn:has(.fa-youtube), a.modal-rede-btn[href*="youtube"]',
    );
    atualizarRede(
      "instagram",
      '.rede-btn.instagram, a.modal-rede-btn:has(.fa-instagram), a.modal-rede-btn[href*="instagram"]',
    );
    atualizarRealRede = (chave, seletor) => {
      if (!dados[chave] || !dados[chave].url) return;
      document.querySelectorAll(seletor).forEach((el) => {
        el.href = dados[chave].url;
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      });
    };

    atualizarRede(
      "youtube",
      ".rede-btn.youtube, a.modal-rede-btn:has(.fa-youtube)",
    );
    atualizarRede(
      "instagram",
      ".rede-btn.instagram, a.modal-rede-btn:has(.fa-instagram)",
    );
    atualizarRede(
      "facebook",
      ".rede-btn.facebook, a.modal-rede-btn:has(.fa-facebook)",
    );
    atualizarRede(
      "whatsapp",
      ".rede-btn.whatsapp, a.modal-rede-btn:has(.fa-whatsapp)",
    );
  } catch (erro) {
    console.warn(
      "Não foi possível carregar os links das redes sociais do JSON.",
      erro,
    );
  }
});
