/**
 * Lógica Definitiva dos Painéis da Lateral Esquerda - Garimpo Fit / Guina
 */
document.addEventListener("DOMContentLoaded", () => {
  iniciarPainelRedes();
  iniciarPainelProdutos();
});

// 1. Painel Superior: Redes Sociais com Carrossel Simples
function iniciarPainelRedes() {
  const container = document.getElementById("container-redes-slide");
  if (!container) return;

  const redes = [
    {
      nome: "YouTube",
      link: "https://youtube.com",
      icone: "fab fa-youtube",
      cor: "#ef4444",
    },
    {
      nome: "Instagram",
      link: "https://instagram.com",
      icone: "fab fa-instagram",
      cor: "#ec4899",
    },
    {
      nome: "Facebook",
      link: "https://facebook.com",
      icone: "fab fa-facebook",
      cor: "#3b82f6",
    },
    {
      nome: "Canal WhatsApp",
      link: "https://whatsapp.com",
      icone: "fab fa-whatsapp",
      cor: "#22c55e",
    },
  ];

  let indice = 0;
  function renderRede() {
    const r = redes[indice];
    container.innerHTML = `
      <a href="${r.link}" target="_blank" rel="noopener noreferrer" style="color: white; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%; text-decoration: none;">
        <i class="${r.icone}" style="font-size: 2.5rem; color: ${r.cor}; margin-bottom: 6px;"></i>
        <span style="font-weight: bold; font-size: 0.85rem; color: #ffffff;">${r.nome}</span>
        <span style="font-size: 0.65rem; color: #94a3b8; margin-top: 2px;">Clique para acessar &rarr;</span>
      </a>
    `;
    indice = (indice + 1) % redes.length;
  }

  renderRede();
  setInterval(renderRede, 4000);
}

// 2. Painel Inferior: Produtos (Efeito Álbum / Pulo vertical)
async function iniciarPainelProdutos() {
  const container = document.getElementById("container-produtos-slide");
  if (!container) return;

  let produtos = [];

  // Pega da memória global se existir
  if (window.getProdutosMemoria) {
    produtos = window.getProdutosMemoria();
  }

  // Se não estiver na memória, busca do JSON
  if (!produtos || produtos.length === 0) {
    try {
      let res = await fetch("data/produtos.json");
      if (!res.ok) res = await fetch("produtos.json");
      if (res.ok) produtos = await res.json();
    } catch (e) {}
  }

  if (!produtos || produtos.length === 0) {
    container.innerHTML = `<span style="color: #64748b; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; height: 100%;">Nenhum produto cadastrado</span>`;
    return;
  }

  // Monta todos os produtos em HTML absoluto para o efeito de transição
  container.innerHTML = produtos
    .map((p, index) => {
      const ext = p.extensaoImg || "webp";
      const imgPrincipal = `imgvenda/${p.id}-img1.${ext}`;
      const classeAtiva = index === 0 ? "ativo" : "";

      return `
      <a href="${p.linkVenda || "#"}" target="_blank" rel="noopener noreferrer" class="painel-slide-item ${classeAtiva}" title="${p.nome}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-decoration: none; padding: 10px; box-sizing: border-box;">
        <img src="${imgPrincipal}" alt="${p.nome}" onerror="this.src='https://placehold.co/200x200?text=FOTO'" style="max-height: 280px; max-width: 100%; object-fit: contain; border-radius: 6px; background: #fff; padding: 4px;">
        <span class="painel-produto-nome" style="color: #f8fafc; font-size: 0.8rem; font-weight: 600; margin-top: 8px; text-align: center;">${p.nome}</span>
        <span class="painel-produto-preco" style="color: #22c55e; font-size: 0.95rem; font-weight: bold; margin-top: 4px;">R$ ${Number(p.preco || 0).toFixed(2)}</span>
      </a>
    `;
    })
    .join("");

  const items = container.querySelectorAll(".painel-slide-item");
  if (items.length <= 1) return;

  let indiceAtual = 0;
  setInterval(() => {
    items[indiceAtual].classList.remove("ativo");
    items[indiceAtual].classList.add("saindo");

    const proximoIndice = (indiceAtual + 1) % items.length;

    setTimeout(() => {
      items[indiceAtual].classList.remove("saindo");
    }, 600);

    items[proximoIndice].classList.remove("saindo");
    items[proximoIndice].classList.add("ativo");

    indiceAtual = proximoIndice;
  }, 2000);
}
