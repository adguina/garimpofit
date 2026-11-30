/**
- Motor Principal da Vitrine: Carregamento, Filtros Combinados, Galeria e Paginação
 */
document.addEventListener("DOMContentLoaded", () => {
  initVitrine();
  initAdminModalVitrine();
});

const ITENS_POR_PAGINA = 20; // 4 colunas x 5 linhas
const MAX_PAGINAS = 4;

const CATEGORIAS_FIXAS = [
  "ACESSÓRIOS",
  "FERRAMENTAS",
  "ROUPAS",
  "BRINQUEDO",
  "PESCA",
  "CASA",
];

let todosProdutos = [];
let produtosFiltrados = [];
let paginaAtual = 1;

async function initVitrine() {
  atualizarSelectCategorias();
  await carregarVitrine();

  const inputBusca = document.getElementById("input-busca");
  const selectCategoria = document.getElementById("select-categoria");

  if (inputBusca) {
    inputBusca.addEventListener("input", () => {
      paginaAtual = 1;
      aplicarFiltros();
    });
  }

  if (selectCategoria) {
    selectCategoria.addEventListener("change", () => {
      paginaAtual = 1;
      aplicarFiltros();
    });
  }
}

window.carregarVitrine = async function () {
  // Limpa registros antigos de teste da memória local na primeira vez
  if (!localStorage.getItem("vendas_limpo_v1")) {
    localStorage.removeItem("vendas_produtos_local");
    localStorage.setItem("vendas_limpo_v1", "true");
  }

  try {
    const response = await fetch("data/produtos.json");
    if (response.ok) {
      todosProdutos = await response.json();
    }
  } catch (error) {
    console.warn("Não foi possível ler data/produtos.json diretamente.", error);
    todosProdutos = [];
  }

  const localProd = localStorage.getItem("vendas_produtos_local");
  if (localProd) {
    try {
      const parsed = JSON.parse(localProd);
      if (Array.isArray(parsed) && parsed.length > 0) {
        todosProdutos = parsed;
      }
    } catch (e) {}
  }

  todosProdutos = todosProdutos.slice(0, 50);
  aplicarFiltros();
};

function atualizarSelectCategorias() {
  const selectCategoria = document.getElementById("select-categoria");
  if (!selectCategoria) return;

  const valorAnterior = selectCategoria.value;
  selectCategoria.innerHTML =
    '<option value="">Todas as categorias</option>' +
    CATEGORIAS_FIXAS.map(
      (cat) => `<option value="${cat}">${cat}</option>`,
    ).join("");

  if (valorAnterior) {
    selectCategoria.value = valorAnterior;
  }
}

function aplicarFiltros() {
  const inputBusca = document.getElementById("input-busca");
  const selectCategoria = document.getElementById("select-categoria");

  const termoBusca = inputBusca ? inputBusca.value.trim().toUpperCase() : "";
  const categoriaSelecionada = selectCategoria
    ? selectCategoria.value.trim().toUpperCase()
    : "";

  produtosFiltrados = todosProdutos.filter((prod) => {
    const nomeMatch = (prod.nome || "").toUpperCase().includes(termoBusca);
    const catMatch =
      categoriaSelecionada === "" ||
      (prod.categoria || "").toUpperCase() === categoriaSelecionada;
    return nomeMatch && catMatch;
  });

  renderizarProdutos();
  renderizarPaginacao();
}

function renderizarProdutos() {
  const grid = document.getElementById("products-grid");
  const emptyState = document.getElementById("empty-state");
  if (!grid || !emptyState) return;

  if (produtosFiltrados.length === 0) {
    grid.innerHTML = "";
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const fim = inicio + ITENS_POR_PAGINA;
  const itensPagina = produtosFiltrados.slice(inicio, fim);

  grid.innerHTML = itensPagina
    .map((prod) => {
      const ext = prod.extensaoImg || "webp";
      const img1 = `imgvenda/${prod.id}-img1.${ext}`;
      const img2 = `imgvenda/${prod.id}-img2.${ext}`;
      const img3 = `imgvenda/${prod.id}-img3.${ext}`;

      const precoFormatado = Number(prod.preco || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
      const fallbackPlaceholder = `https://placehold.co/300x300/f1f5f9/64748b?text=ID+${prod.id}`;

      return `
      <article class="product-card" data-id="${prod.id}">
        <div class="product-gallery">
          <div class="product-thumbs">
            <div class="thumb-item active" data-img="${img1}" title="Foto Principal">
              <img src="${img1}" alt="Miniatura 1" onerror="this.src='${fallbackPlaceholder}'">
            </div>
            <div class="thumb-item" data-img="${img2}" title="Foto 2">
              <img src="${img2}" alt="Miniatura 2" onerror="this.src='${fallbackPlaceholder}'">
            </div>
            <div class="thumb-item" data-img="${img3}" title="Foto 3">
              <img src="${img3}" alt="Miniatura 3" onerror="this.src='${fallbackPlaceholder}'">
            </div>
          </div>
          <div class="main-img-wrapper">
            <img src="${img1}" alt="${prod.nome}" class="main-product-img" onerror="this.src='${fallbackPlaceholder}'">
          </div>
        </div>

        <div class="product-info">
          <span class="product-category">${prod.categoria || "GERAL"}</span>
          <h3 class="product-title" title="${prod.nome}">${prod.nome}</h3>
          <div class="product-price">${precoFormatado}</div>
          <a href="${prod.linkVenda || "#"}" target="_blank" rel="noopener noreferrer" class="btn-buy">
            Comprar
          </a>
        </div>
      </article>
    `;
    })
    .join("");

  ativarInteracaoGaleria();
}

function ativarInteracaoGaleria() {
  const cards = document.querySelectorAll(".product-card");

  cards.forEach((card) => {
    const mainImg = card.querySelector(".main-product-img");
    const thumbs = card.querySelectorAll(".thumb-item");

    thumbs.forEach((thumb) => {
      const trocarImagem = () => {
        const novaSrc = thumb.getAttribute("data-img");
        if (mainImg && novaSrc) {
          mainImg.src = novaSrc;
        }
        thumbs.forEach((t) => t.classList.remove("active"));
        thumb.classList.add("active");
      };

      thumb.addEventListener("mouseenter", trocarImagem);
      thumb.addEventListener("click", trocarImagem);
    });
  });
}

function renderizarPaginacao() {
  const nav = document.getElementById("pagination-nav");
  if (!nav) return;

  const totalItens = produtosFiltrados.length;
  const totalPaginas = Math.min(
    MAX_PAGINAS,
    Math.ceil(totalItens / ITENS_POR_PAGINA),
  );

  if (totalPaginas <= 1) {
    nav.innerHTML = "";
    return;
  }

  let html = "";
  html += `<button type="button" class="page-btn" ${paginaAtual === 1 ? "disabled" : ""} data-page="${paginaAtual - 1}" aria-label="Página anterior">&lsaquo;</button>`;

  for (let i = 1; i <= totalPaginas; i++) {
    html += `<button type="button" class="page-btn ${i === paginaAtual ? "active" : ""}" data-page="${i}">${i}</button>`;
  }

  html += `<button type="button" class="page-btn" ${paginaAtual === totalPaginas ? "disabled" : ""} data-page="${paginaAtual + 1}" aria-label="Próxima página">&rsaquo;</button>`;

  nav.innerHTML = html;

  nav.querySelectorAll(".page-btn:not([disabled])").forEach((btn) => {
    btn.addEventListener("click", () => {
      const novaPagina = parseInt(btn.getAttribute("data-page"), 10);
      if (novaPagina && novaPagina !== paginaAtual) {
        paginaAtual = novaPagina;
        renderizarProdutos();
        renderizarPaginacao();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });
}

// --- LÓGICA DE ABERTURA DOS MODAIS ADMIN NA VITRINE ---
function initAdminModalVitrine() {
  const linkGuina = document.getElementById("link-admin-guina");
  const modalLogin = document.getElementById("modal-login");
  const formLogin = document.getElementById("form-login");
  const modalProduto = document.getElementById("modal-produto");
  const modalPublicidade = document.getElementById("modal-publicidade");

  const ADMIN_USER = "admoraes73";
  const ADMIN_PIN = "##Duda2010@@73";

  if (linkGuina && modalLogin) {
    linkGuina.addEventListener("click", (e) => {
      e.preventDefault();
      modalLogin.classList.add("open");
      modalLogin.setAttribute("aria-hidden", "false");
    });
  }

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-close");
      const targetModal = document.getElementById(targetId);
      if (targetModal) {
        targetModal.classList.remove("open");
        targetModal.setAttribute("aria-hidden", "true");
      }
    });
  });

  if (formLogin) {
    formLogin.addEventListener("submit", (e) => {
      e.preventDefault();
      const userVal = document.getElementById("login-user").value.trim();
      const pinVal = document.getElementById("login-pin").value.trim();

      if (userVal === ADMIN_USER && pinVal === ADMIN_PIN) {
        if (modalLogin) {
          modalLogin.classList.remove("open");
          modalLogin.setAttribute("aria-hidden", "true");
        }
        if (modalProduto) {
          modalProduto.classList.add("open");
          modalProduto.setAttribute("aria-hidden", "false");
        }
        formLogin.reset();
      } else {
        alert("Usuário ou PIN incorretos!");
      }
    });
  }

  const btnAbrirPub = document.getElementById("btn-abrir-publicidade");
  if (btnAbrirPub) {
    btnAbrirPub.addEventListener("click", () => {
      if (modalProduto) {
        modalProduto.classList.remove("open");
        modalProduto.setAttribute("aria-hidden", "true");
      }
      if (modalPublicidade) {
        modalPublicidade.classList.add("open");
        modalPublicidade.setAttribute("aria-hidden", "false");
      }
    });
  }
}
