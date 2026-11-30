/**
 * Painel Administrativo - Integração Direta com Servidor Local (Node.js) e Vitrine Instantânea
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
  "CASA",
];

const API_BASE_URL = "http://localhost:5300";
let produtosMemoria = [];

async function initAdminSystem() {
  await carregarProdutosMemoria();
  popularSelectCategoriasAdmin();
  renderizarListaPublicidadesAtivas();

  const linkGuina = document.getElementById("link-admin-guina");
  const modalLogin = document.getElementById("modal-login");
  const modalProduto = document.getElementById("modal-produto");
  const modalPublicidade = document.getElementById("modal-publicidade");

  if (linkGuina) {
    linkGuina.addEventListener("click", (e) => {
      e.preventDefault();
      abrirModal(modalLogin);
    });
  }

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const modalId = btn.getAttribute("data-close");
      fecharModal(document.getElementById(modalId));
    });
  });

  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        fecharModal(overlay);
      }
    });
  });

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
        fecharModal(modalLogin);
        formLogin.reset();
        abrirModal(modalProduto);
        atualizarContadorProdutos();
      } else {
        showToast("Usuário ou PIN incorretos!", "error");
      }
    });
  }

  const btnAbrirPub = document.getElementById("btn-abrir-publicidade");
  if (btnAbrirPub) {
    btnAbrirPub.addEventListener("click", () => {
      fecharModal(modalProduto);
      abrirModal(modalPublicidade);
      renderizarListaPublicidadesAtivas();
    });
  }

  // Preview das 3 fotos selecionadas (Produtos)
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
              <img src="${evt.target.result}" alt="Foto ${i + 1}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px; margin-right: 8px;">
              <span class="preview-badge ${i === 0 ? "principal" : ""}">${i === 0 ? "Principal (-img1)" : `Foto (-img${i + 1})`}</span>
            `;
            previewContainer.appendChild(card);
          };
          reader.readAsDataURL(file);
        }
      }
    });
  }

  // Submissão do formulário de Produtos direto para o servidor Node.js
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
      const filesInput = document.getElementById("prod-fotos");

      if (!id || !nome || isNaN(preco) || !categoria) {
        showToast("Preencha todos os campos obrigatórios!", "warning");
        return;
      }

      const files = filesInput.files;
      if (files.length < 3) {
        showToast("Selecione exatamente 3 fotos para o produto!", "warning");
        return;
      }

      const primeiraExt = (
        files[0].name.split(".").pop() || "webp"
      ).toLowerCase();

      try {
        for (let i = 0; i < 3; i++) {
          const file = files[i];
          const ext = (file.name.split(".").pop() || "webp").toLowerCase();
          const novoNome = `${id}-img${i + 1}.${ext}`;

          const base64Data = await converterArquivoParaBase64(file);

          const resImg = await fetch(`${API_BASE_URL}/api/salvar-imagem`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nomeArquivo: novoNome,
              imagemBase64: base64Data,
            }),
          });

          if (!resImg.ok) {
            throw new Error(`Falha ao salvar a imagem ${novoNome}`);
          }
        }

        const novoProduto = {
          id,
          nome,
          preco,
          categoria,
          linkVenda,
          extensaoImg: primeiraExt,
        };

        const existeIdx = produtosMemoria.findIndex((p) => p.id === id);
        if (existeIdx >= 0) {
          produtosMemoria[existeIdx] = novoProduto;
        } else {
          produtosMemoria.unshift(novoProduto);
        }

        const resJson = await fetch(`${API_BASE_URL}/api/salvar-json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(produtosMemoria),
        });

        if (!resJson.ok) {
          throw new Error("Falha ao atualizar data/produtos.json");
        }

        localStorage.setItem(
          "vendas_produtos_local",
          JSON.stringify(produtosMemoria),
        );
        atualizarContadorProdutos();

        showToast(
          `Produto ${id} salvo diretamente nas pastas do projeto!`,
          "success",
        );
        formProduto.reset();

        const previewContainer = document.getElementById(
          "preview-fotos-produto",
        );
        if (previewContainer) previewContainer.innerHTML = "";

        if (typeof window.carregarVitrine === "function") {
          window.carregarVitrine();
        }
      } catch (err) {
        console.error(err);
        showToast(
          "Erro ao salvar no servidor. Verifique se 'node server.js' está rodando.",
          "error",
        );
      }
    });
  }

  // Submissão do formulário de Publicidades (Carrossel)
  const formPublicidade = document.getElementById("form-publicidade");
  if (formPublicidade) {
    formPublicidade.addEventListener("submit", async (e) => {
      e.preventDefault();
      const slot = document.getElementById("pub-slot").value; // ex: puimg1
      const titulo = document
        .getElementById("pub-titulo")
        .value.trim()
        .toUpperCase();
      const link = document.getElementById("pub-link").value.trim();
      const fileInput = document.getElementById("pub-foto");

      try {
        let extensao = "webp";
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
        }

        let pubsMemoria = [];
        try {
          const resPubs = await fetch("data/publicidade.json");
          if (resPubs.ok) pubsMemoria = await resPubs.json();
        } catch (err) {}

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

        showToast(`Banner ${slot} salvo com sucesso no servidor!`, "success");
        formPublicidade.reset();
        renderizarListaPublicidadesAtivas();

        if (typeof window.carregarCarrossel === "function") {
          window.carregarCarrossel();
        }
      } catch (err) {
        console.error(err);
        showToast("Erro ao salvar publicidade no servidor.", "error");
      }
    });
  }

  // Botões manuais de sincronização
  const btnExportJson = document.getElementById("btn-exportar-json");
  if (btnExportJson) {
    btnExportJson.addEventListener("click", async () => {
      try {
        const resJson = await fetch(`${API_BASE_URL}/api/salvar-json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(produtosMemoria),
        });
        if (resJson.ok) {
          showToast("data/produtos.json sincronizado no servidor!", "success");
        }
      } catch (e) {
        showToast("Servidor offline.", "error");
      }
    });
  }

  const btnExportPubJson = document.getElementById("btn-exportar-pub-json");
  if (btnExportPubJson) {
    btnExportPubJson.addEventListener("click", async () => {
      showToast("Configurações salvas diretamente pelo servidor.", "success");
    });
  }
}

async function renderizarListaPublicidadesAtivas() {
  const listaEl = document.getElementById("lista-publicidades-ativas");
  if (!listaEl) return;
  listaEl.innerHTML = "<li>Carregando banners...</li>";

  try {
    const res = await fetch("data/publicidade.json");
    if (!res.ok) {
      listaEl.innerHTML = "<li>Nenhum banner configurado ainda.</li>";
      return;
    }
    const pubs = await res.json();
    if (pubs.length === 0) {
      listaEl.innerHTML = "<li>Nenhum banner configurado ainda.</li>";
      return;
    }

    listaEl.innerHTML = pubs
      .map(
        (p) => `
      <li style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #eee; font-size: 0.85rem;">
        <span><strong>${p.slot}</strong>: ${p.titulo || "Sem título"}</span>
        <span style="color: #64748b; font-size: 0.75rem;">${p.link ? "Link OK" : ""}</span>
      </li>
    `,
      )
      .join("");
  } catch (e) {
    listaEl.innerHTML = "<li>Nenhum banner cadastrado.</li>";
  }
}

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

function abrirModal(modalEl) {
  if (modalEl) modalEl.classList.add("open");
}

function fecharModal(modalEl) {
  if (modalEl) modalEl.classList.remove("open");
}

window.getProdutosMemoria = () => produtosMemoria;
