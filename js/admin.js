/**
- Painel Administrativo - Garimpo Fit
 */
document.addEventListener("DOMContentLoaded", () => {
  initAdminSystem();
});

const ADMIN_CREDENTIALS = {
  user: "admoraes73",
  pin: "##Duda2010@@73",
};

const CATEGORIAS_VALIDAS = [
  "ACESSÓRIOS",
  "FERRAMENTAS",
  "ROUPAS",
  "BRINQUEDO",
  "PESCA",
  "SUPLEMENTO",
];

const API_BASE_URL = "http://localhost:5300";
let produtosMemoria = [];
let paginaAtualAdmin = 1;
const itensPorPaginaAdmin = 5;

function showToast(mensagem, tipo = "success") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.style.cssText =
      "position: fixed; bottom: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px;";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.textContent = mensagem;

  let cor = "#16a34a"; // success
  if (tipo === "error") cor = "#dc2626";
  if (tipo === "warning") cor = "#ca8a04";
  if (tipo === "info") cor = "#2563eb";

  toast.style.cssText = `background: ${cor}; color: white; padding: 10px 16px; border-radius: 6px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); font-family: Arial, sans-serif; font-size: 0.9rem; opacity: 0; transition: opacity 0.3s ease;`;

  container.appendChild(toast);
  setTimeout(() => (toast.style.opacity = "1"), 10);

  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

async function initAdminSystem() {
  await carregarProdutosMemoria();
  popularSelectCategoriasAdmin();
  await renderizarTabelaBannersAdmin();

  const modalLogin = document.getElementById("modal-login");
  const dashboard = document.getElementById("admin-dashboard");
  const modalProduto = document.getElementById("modal-produto");
  const modalPublicidade = document.getElementById("modal-publicidade");

  // Formulário de Login
  const formLogin = document.getElementById("form-login");
  if (formLogin) {
    formLogin.addEventListener("submit", (e) => {
      e.preventDefault();
      const userVal = document.getElementById("login-user").value.trim();
      const pinVal = document.getElementById("login-pin").value.trim();

      if (
        userVal === ADMIN_CREDENTIALS.user &&
        pinVal === ADMIN_CREDENTIALS.pin
      ) {
        showToast("Login efetuado com sucesso!", "success");
        if (modalLogin) modalLogin.classList.remove("open");
        if (dashboard) dashboard.style.display = "block";
        formLogin.reset();
      } else {
        showToast("Usuário ou PIN incorretos!", "error");
      }
    });
  }

  // Ações do Dashboard
  const cardProdutos = document.getElementById("card-abrir-produtos");
  if (cardProdutos) {
    cardProdutos.addEventListener("click", () => {
      if (modalProduto) modalProduto.classList.add("open");
      atualizarContadorProdutos();
      renderizarTabelaGerenciamento();
    });
  }

  const cardBanners = document.getElementById("card-abrir-banners");
  if (cardBanners) {
    cardBanners.addEventListener("click", () => {
      if (modalPublicidade) modalPublicidade.classList.add("open");
      renderizarTabelaBannersAdmin();
    });
  }

  // Fechar Modais
  const btnFecharProd = document.getElementById("fechar-modal-produto");
  if (btnFecharProd) {
    btnFecharProd.addEventListener("click", () => {
      if (modalProduto) modalProduto.classList.remove("open");
    });
  }

  const btnFecharPub = document.getElementById("fechar-modal-publicidade");
  if (btnFecharPub) {
    btnFecharPub.addEventListener("click", () => {
      if (modalPublicidade) modalPublicidade.classList.remove("open");
    });
  }

  // Preview de fotos de produtos
  const inputFotosProd = document.getElementById("prod-fotos");
  if (inputFotosProd) {
    inputFotosProd.addEventListener("change", (e) => {
      const files = e.target.files;
      const previewContainer = document.getElementById("preview-fotos-produto");
      if (!previewContainer) return;
      previewContainer.innerHTML = "";

      if (files.length > 0) {
        const limit = Math.min(files.length, 3);
        for (let i = 0; i < limit; i++) {
          const file = files[i];
          const reader = new FileReader();
          reader.onload = function (evt) {
            const card = document.createElement("div");
            card.className = "preview-card";
            card.innerHTML = `
              <img src="${evt.target.result}" alt="Foto ${i + 1}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; margin-right: 8px;">
              <span class="preview-badge ${i === 0 ? "principal" : ""}">${i === 0 ? "Principal (-img1)" : `Foto (-img${i + 1})`}</span>
            `;
            previewContainer.appendChild(card);
          };
          reader.readAsDataURL(file);
        }
      }
    });
  }

  // Submissão de Produtos (Com suporte ao Parceiro ML, SH, OU)
  const formProduto = document.getElementById("form-produto");
  if (formProduto) {
    formProduto.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("prod-id").value.trim().toUpperCase();
      const nome = document
        .getElementById("prod-nome")
        .value.trim()
        .toUpperCase();
      const preco = parseFloat(document.getElementById("prod-preco").value);
      const categoria = document.getElementById("prod-categoria").value;
      const linkVenda = document.getElementById("prod-link").value.trim();

      // Captura o parceiro selecionado nos radio buttons
      const radioParceiro = document.querySelector(
        'input[name="prod-parceiro"]:checked',
      );
      const parceiro = radioParceiro ? radioParceiro.value : "OU";

      const filesInput = document.getElementById("prod-fotos");

      if (!id || !nome || isNaN(preco) || !categoria) {
        showToast("Preencha todos os campos obrigatórios!", "warning");
        return;
      }

      const files = filesInput.files;
      let primeiraExt = "webp";
      const produtoExistente = produtosMemoria.find((p) => p.id === id);
      const isModoEdicao = document
        .getElementById("prod-id")
        .hasAttribute("readonly");

      // Impede salvar novo produto se o ID já existir na memória
      if (!isModoEdicao && produtoExistente) {
        showToast(
          `O ID "${id}" já está em uso! Escolha outro código ou edite o existente.`,
          "error",
        );
        return;
      }

      if (files.length > 0) {
        if (files.length < 3 && !isModoEdicao) {
          showToast(
            "Selecione exatamente 3 fotos para o novo produto!",
            "warning",
          );
          return;
        }

        primeiraExt = (files[0].name.split(".").pop() || "webp").toLowerCase();

        try {
          const limit = Math.min(files.length, 3);
          for (let i = 0; i < limit; i++) {
            const file = files[i];
            const ext = (file.name.split(".").pop() || "webp").toLowerCase();
            const novoNome = `${id}-img${i + 1}.${ext}`;
            const base64Data = await converterArquivoParaBase64(file);

            await fetch(`${API_BASE_URL}/api/salvar-imagem`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                nomeArquivo: novoNome,
                imagemBase64: base64Data,
              }),
            });
          }
        } catch (err) {
          showToast("Erro ao enviar imagens ao servidor.", "error");
          return;
        }
      } else if (produtoExistente) {
        primeiraExt = produtoExistente.extensaoImg || "webp";
      } else {
        showToast(
          "Selecione exatamente 3 fotos para o novo produto!",
          "warning",
        );
        return;
      }

      try {
        const novoProduto = {
          id,
          nome,
          preco,
          categoria,
          linkVenda,
          parceiro, // Salva o parceiro (ML, SH ou OU)
          extensaoImg: primeiraExt,
        };

        const existeIdx = produtosMemoria.findIndex((p) => p.id === id);
        if (existeIdx >= 0) {
          produtosMemoria[existeIdx] = novoProduto;
        } else {
          produtosMemoria.unshift(novoProduto);
        }

        await fetch(`${API_BASE_URL}/api/salvar-json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(produtosMemoria),
        });

        localStorage.setItem(
          "vendas_produtos_local",
          JSON.stringify(produtosMemoria),
        );
        atualizarContadorProdutos();
        renderizarTabelaGerenciamento();

        showToast(`Produto ${id} salvo com sucesso!`, "success");
        formProduto.reset();
        document.getElementById("prod-id").removeAttribute("readonly");
        document.getElementById("preview-fotos-produto").innerHTML = "";
      } catch (err) {
        showToast("Erro ao salvar no servidor.", "error");
      }
    });
  }

  // Submissão do formulário de Banners (Publicidades)
  const formPublicidade = document.getElementById("form-publicidade");
  if (formPublicidade) {
    formPublicidade.addEventListener("submit", async (e) => {
      e.preventDefault();
      const slot = document.getElementById("pub-slot").value;
      const titulo = document
        .getElementById("pub-titulo")
        .value.trim()
        .toUpperCase();
      const link = document.getElementById("pub-link").value.trim();
      const fileInput = document.getElementById("pub-foto");

      try {
        let pubsMemoria = [];
        try {
          const resPubs = await fetch("data/publicidade.json");
          if (resPubs.ok) pubsMemoria = await resPubs.json();
        } catch (err) {}

        const bannerExistente = pubsMemoria.find((p) => p.slot === slot);
        let extensao = bannerExistente
          ? bannerExistente.extensao || "webp"
          : "webp";

        if (fileInput.files.length > 0) {
          const file = fileInput.files[0];
          extensao = (file.name.split(".").pop() || "webp").toLowerCase();
          const nomeArquivo = `${slot}.${extensao}`;
          const base64Data = await converterArquivoParaBase64(file);

          const resPubImg = await fetch(
            `${API_BASE_URL}/api/salvar-pub-imagem`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ nomeArquivo, imagemBase64: base64Data }),
            },
          );

          if (!resPubImg.ok) {
            throw new Error(`Falha ao salvar o banner ${nomeArquivo}`);
          }
        } else if (!bannerExistente) {
          showToast("Selecione uma imagem para o novo banner!", "warning");
          return;
        }

        const idx = pubsMemoria.findIndex((p) => p.slot === slot);
        const novaPub = { slot, titulo, link, extensao };
        if (idx >= 0) {
          pubsMemoria[idx] = novaPub;
        } else {
          pubsMemoria.push(novaPub);
        }

        const resPubJson = await fetch(`${API_BASE_URL}/api/salvar-pub-json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(pubsMemoria),
        });

        if (!resPubJson.ok) {
          throw new Error("Falha ao salvar publicidade.json");
        }

        showToast(`Banner ${slot} salvo com sucesso!`, "success");
        formPublicidade.reset();
        document.getElementById("pub-slot").removeAttribute("disabled");
        await popularSelectBannersAdmin();
        await renderizarTabelaBannersAdmin();
      } catch (err) {
        console.error(err);
        showToast("Erro ao salvar publicidade no servidor.", "error");
      }
    });
  }

  // Botão Sincronizar publicidade.json
  const btnSyncPub = document.getElementById("btn-exportar-pub-json");
  if (btnSyncPub) {
    btnSyncPub.addEventListener("click", async () => {
      try {
        const res = await fetch("data/publicidade.json");
        if (!res.ok) {
          showToast("Nenhum banner para sincronizar.", "warning");
          return;
        }
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "publicidade.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("Arquivo publicidade.json gerado para download!", "success");
      } catch (e) {
        showToast("Erro ao sincronizar publicidade.json", "error");
      }
    });
  }
}

// --- TABELA DE PRODUTOS E PAGINAÇÃO ---
function renderizarTabelaGerenciamento() {
  let container = document.getElementById("tabela-produtos-admin");
  if (!container) return;

  if (produtosMemoria.length === 0) {
    container.innerHTML = `<p style="padding: 1rem; color: #64748b; text-align: center;">Nenhum produto cadastrado ainda.</p>`;
    return;
  }

  const totalPaginas = Math.ceil(produtosMemoria.length / itensPorPaginaAdmin);
  if (paginaAtualAdmin > totalPaginas) paginaAtualAdmin = totalPaginas || 1;

  const inicio = (paginaAtualAdmin - 1) * itensPorPaginaAdmin;
  const fim = inicio + itensPorPaginaAdmin;
  const produtosPagina = produtosMemoria.slice(inicio, fim);

  container.innerHTML = `
    <div class="tabela-container">
      <h3 style="font-size: 1rem; margin-bottom: 10px; color: #334155;">Produtos Cadastrados (${produtosMemoria.length})</h3>
      <table class="tabela-admin">
        <thead>
          <tr>
            <th style="width: 60px; text-align: center;">Foto</th>
            <th>ID</th>
            <th>Nome</th>
            <th>Preço</th>
            <th style="text-align: center;">Ações</th>
          </tr>
        </thead>
        <tbody>
          ${produtosPagina
            .map(
              (p) => `
            <tr>
              <td style="text-align: center;">
                <img src="imgvenda/${p.id}-img1.${p.extensaoImg || "webp"}" alt="${p.id}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;" onerror="this.src='https://placehold.co/40x40?text=IMG'">
              </td>
              <td style="font-weight: bold;">${p.id}</td>
              <td>${p.nome}</td>
              <td>R$ ${Number(p.preco).toFixed(2)}</td>
              <td style="text-align: center;">
                <button type="button" onclick="carregarProdutoParaEdicao('${p.id}')" style="background: #3b82f6; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; margin-right: 4px;">Editar</button>
                <button type="button" onclick="excluirProdutoAdmin('${p.id}')" style="background: #ef4444; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">Excluir</button>
              </td>
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>
      <div class="pagination-admin">
        ${Array.from(
          { length: totalPaginas },
          (_, i) => `
          <button type="button" class="${paginaAtualAdmin === i + 1 ? "active" : ""}" onclick="mudarPaginaAdmin(${i + 1})">${i + 1}</button>
        `,
        ).join("")}
      </div>
    </div>
  `;
}

window.mudarPaginaAdmin = function (pagina) {
  paginaAtualAdmin = pagina;
  renderizarTabelaGerenciamento();
};

window.carregarProdutoParaEdicao = function (id) {
  const produto = produtosMemoria.find((p) => p.id === id);
  if (!produto) return;

  document.getElementById("prod-id").value = produto.id;
  document.getElementById("prod-id").setAttribute("readonly", true);
  document.getElementById("prod-nome").value = produto.nome;
  document.getElementById("prod-preco").value = produto.preco;
  document.getElementById("prod-categoria").value = produto.categoria;
  document.getElementById("prod-link").value = produto.linkVenda || "";

  // Seleciona o radio button correspondente ao parceiro salvo (ML, SH ou OU)
  const parceiroSalvo = produto.parceiro || "OU";
  const radioEl = document.querySelector(
    `input[name="prod-parceiro"][value="${parceiroSalvo}"]`,
  );
  if (radioEl) {
    radioEl.checked = true;
  }

  showToast(
    `Modo edição: ${id}. Selecione as 3 fotos novamente e salve.`,
    "info",
  );
};

window.excluirProdutoAdmin = async function (id) {
  if (!confirm(`Deseja realmente excluir o produto ${id}?`)) return;

  produtosMemoria = produtosMemoria.filter((p) => p.id !== id);

  try {
    const resJson = await fetch(`${API_BASE_URL}/api/salvar-json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(produtosMemoria),
    });

    if (!resJson.ok) throw new Error("Erro ao atualizar o JSON no servidor.");

    localStorage.setItem(
      "vendas_produtos_local",
      JSON.stringify(produtosMemoria),
    );
    atualizarContadorProdutos();
    renderizarTabelaGerenciamento();

    showToast(`Produto ${id} excluído com sucesso!`, "success");
  } catch (err) {
    showToast("Erro ao excluir no servidor.", "error");
  }
};

// --- POPULAR SELECT DE BANNERS (MANTENDO TODOS OS DISPONÍVEIS) ---
async function popularSelectBannersAdmin(slotSelecionadoParaEdicao = null) {
  const selectPub = document.getElementById("pub-slot");
  if (!selectPub) return;

  let htmlOptions = "";
  for (let i = 1; i <= 10; i++) {
    const slotKey = `puimg${i}`;
    htmlOptions += `<option value="${slotKey}">${slotKey} (Banner ${i})</option>`;
  }

  selectPub.innerHTML = htmlOptions;
  if (slotSelecionadoParaEdicao) {
    selectPub.value = slotSelecionadoParaEdicao;
  }
}

// --- RENDERIZAR TABELA E LISTA DE BANNERS NO ADMIN ---
async function renderizarTabelaBannersAdmin() {
  await popularSelectBannersAdmin();

  const listaContainer = document.getElementById("lista-publicidades-ativas");
  if (!listaContainer) return;

  listaContainer.innerHTML = `<li style="padding: 10px; color: #64748b; text-align: center;">Carregando banners...</li>`;

  try {
    const res = await fetch("data/publicidade.json");
    if (!res.ok) {
      listaContainer.innerHTML = `<li style="padding: 10px; color: #64748b; text-align: center;">Nenhum banner configurado ainda.</li>`;
      return;
    }
    const pubs = await res.json();
    if (pubs.length === 0) {
      listaContainer.innerHTML = `<li style="padding: 10px; color: #64748b; text-align: center;">Nenhum banner configurado ainda.</li>`;
      return;
    }

    listaContainer.innerHTML = pubs
      .map(
        (p) => `
      <li style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid #e2e8f0; gap: 10px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <img src="imgsistema/${p.slot}.${p.extensao || "webp"}" alt="${p.slot}" style="width: 50px; height: 30px; object-fit: cover; border-radius: 4px;" onerror="this.src='https://placehold.co/50x30?text=BANNER'">
          <div>
            <strong style="font-size: 0.85rem; color: #1e293b;">${p.slot}</strong> - <span style="font-size: 0.85rem; color: #64748b;">${p.titulo || "Sem título"}</span>
          </div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button type="button" onclick="carregarBannerParaEdicao('${p.slot}')" style="background: #3b82f6; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">Editar</button>
          <button type="button" onclick="excluirBannerAdmin('${p.slot}')" style="background: #ef4444; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">Excluir</button>
        </div>
      </li>
    `,
      )
      .join("");
  } catch (e) {
    listaContainer.innerHTML = `<li style="padding: 10px; color: #64748b; text-align: center;">Nenhum banner cadastrado.</li>`;
  }
}

window.carregarBannerParaEdicao = async function (slot) {
  try {
    await popularSelectBannersAdmin(slot);

    const res = await fetch("data/publicidade.json");
    if (!res.ok) return;
    const pubs = await res.json();
    const banner = pubs.find((p) => p.slot === slot);
    if (!banner) return;

    document.getElementById("pub-slot").value = banner.slot;
    document.getElementById("pub-slot").removeAttribute("disabled");
    document.getElementById("pub-titulo").value = banner.titulo || "";
    document.getElementById("pub-link").value = banner.link || "";

    showToast(`Modo edição: ${slot}. Altere os dados e salve.`, "info");
  } catch (e) {
    showToast("Erro ao carregar banner para edição.", "error");
  }
};

window.excluirBannerAdmin = async function (slot) {
  if (!confirm(`Deseja realmente excluir o ${slot}?`)) return;

  try {
    const res = await fetch("data/publicidade.json");
    if (!res.ok) return;
    let pubs = await res.json();

    pubs = pubs.filter((p) => p.slot !== slot);

    const resJsonFetch = await fetch(`${API_BASE_URL}/api/salvar-pub-json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pubs),
    });

    if (!resJsonFetch.ok) throw new Error("Erro ao atualizar publicidade.json");

    showToast(`Banner ${slot} excluído com sucesso!`, "success");
    renderizarTabelaBannersAdmin();
  } catch (err) {
    showToast("Erro ao excluir banner no servidor.", "error");
  }
};

function converterArquivoParaBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (evt) => resolve(evt.target.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

async function carregarProdutosMemoria() {
  try {
    const res = await fetch("data/produtos.json");
    if (res.ok) {
      produtosMemoria = await res.json();
      localStorage.setItem(
        "vendas_produtos_local",
        JSON.stringify(produtosMemoria),
      );
      return;
    }
  } catch (e) {}

  const local = localStorage.getItem("vendas_produtos_local");
  if (local) {
    try {
      produtosMemoria = JSON.parse(local);
    } catch (e) {
      produtosMemoria = [];
    }
  }
}

function popularSelectCategoriasAdmin() {
  const select = document.getElementById("prod-categoria");
  if (!select) return;
  select.innerHTML =
    '<option value="">Selecione a categoria...</option>' +
    CATEGORIAS_VALIDAS.map(
      (cat) => `<option value="${cat}">${cat}</option>`,
    ).join("");
}

function atualizarContadorProdutos() {
  const contador = document.getElementById("contador-produtos");
  if (contador) contador.textContent = produtosMemoria.length;
}

window.getProdutosMemoria = () => produtosMemoria;
