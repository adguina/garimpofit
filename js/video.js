/* ==========================================================================
   MOTOR DE MÍDIAS DINÂMICAS COM CONTROLE DE SOM (GARIMPO FIT)
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  initVideosDinamicos();
});

async function initVideosDinamicos() {
  const videoPlayer = document.getElementById("vitrine-video-player");
  const imgFallback = document.getElementById("vitrine-img-fallback");
  const linkContainer = document.getElementById("video-link-container");
  const elementoLegenda = document.getElementById("video-widget-legenda");
  const btnSomToggle = document.getElementById("btn-som-toggle");
  const iconeSom = document.getElementById("icone-som");

  if (!videoPlayer || !imgFallback || !linkContainer) return;

  let temporizador = null;
  let indiceAtual = -1;
  let tentativasErro = 0;
  let usuarioQuerSom = false; // Começa mudo por exigência do navegador, mas o usuário pode ligar

  // Controla o clique no botão de som
  if (btnSomToggle && iconeSom) {
    btnSomToggle.addEventListener("click", (e) => {
      e.preventDefault(); // Evita abrir o link do produto ao clicar no botão de som
      e.stopPropagation();

      usuarioQuerSom = !usuarioQuerSom;
      videoPlayer.muted = !usuarioQuerSom;

      if (usuarioQuerSom) {
        iconeSom.className = "fas fa-volume-up";
        btnSomToggle.title = "Desativar Som";
        videoPlayer.play().catch(() => {});
      } else {
        iconeSom.className = "fas fa-volume-mute";
        btnSomToggle.title = "Ativar Som";
      }
    });
  }

  // Lista padrão de segurança caso o JSON não carregue
  let listaDeVideos = [
    {
      arquivo: "video/video1.mp4",
      link: "#",
      titulo: "Clique para conferir a oferta",
      legenda: "Assista aos melhores garimpos em vídeo!",
    },
    {
      arquivo: "video/video2.mp4",
      link: "#",
      titulo: "Clique para conferir a oferta",
      legenda: "Assista aos melhores garimpos em vídeo!",
    },
    {
      arquivo: "video/video3.mp4",
      link: "#",
      titulo: "Clique para conferir a oferta",
      legenda: "Assista aos melhores garimpos em vídeo!",
    },
  ];

  let fallbackConfig = {
    imagem: "video/imgvideo.png",
    link: "#",
    titulo: "Clique para conferir a oferta",
    legenda: "Assista aos melhores garimpos em vídeo!",
  };

  try {
    const resposta = await fetch("data/videos.json");
    if (resposta.ok) {
      const dados = await resposta.json();
      if (dados.videos && dados.videos.length > 0) {
        listaDeVideos = dados.videos;
      }
      if (dados.fallback) {
        fallbackConfig = dados.fallback;
      }
    }
  } catch (erro) {
    console.warn("Usando lista padrão interna (fetch bloqueado localmente).");
  }

  // Define o caminho da imagem de fallback imediatamente para evitar ícone quebrado
  imgFallback.src = fallbackConfig.imagem;

  // Pré-carrega a imagem de fallback
  const imagemPreload = new Image();
  imagemPreload.src = fallbackConfig.imagem;

  function sortearVideo() {
    if (listaDeVideos.length === 0) return null;
    let novoIndice;
    do {
      novoIndice = Math.floor(Math.random() * listaDeVideos.length);
    } while (novoIndice === indiceAtual && listaDeVideos.length > 1);

    indiceAtual = novoIndice;
    return listaDeVideos[indiceAtual];
  }

  // Função que executa o próximo vídeo da lista
  function reproduzirProximoVideoReal() {
    if (temporizador) {
      clearTimeout(temporizador);
      temporizador = null;
    }

    const itemSorteado = sortearVideo();

    if (!itemSorteado) {
      exibirFallback();
      return;
    }

    const textoTooltip = itemSorteado.titulo || "Clique para conferir a oferta";
    const textoLegenda =
      itemSorteado.legenda || "Assista aos melhores garimpos em vídeo!";

    if (elementoLegenda) {
      elementoLegenda.textContent = textoLegenda;
    }
    linkContainer.href = itemSorteado.link || "#";
    linkContainer.title = textoTooltip;

    // Oculta a imagem estática e exibe o player de vídeo fixo
    imgFallback.style.display = "none";
    videoPlayer.style.display = "block";

    // Define o estado do som baseado na escolha prévia do usuário
    videoPlayer.muted = !usuarioQuerSom;

    videoPlayer.src = itemSorteado.arquivo;
    videoPlayer.load();

    const playPromise = videoPlayer.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Se o navegador bloquear com som, força mudo para garantir que o vídeo rode
        videoPlayer.muted = true;
        if (iconeSom) iconeSom.className = "fas fa-volume-mute";
        usuarioQuerSom = false;

        videoPlayer.play().catch(() => {
          tratarErroVideo();
        });
      });
    }

    // Quando o vídeo termina inteiro, chama o fallback (imagem por 2s)
    videoPlayer.onended = () => {
      tentativasErro = 0;
      exibirFallback();
    };

    videoPlayer.onerror = () => {
      tratarErroVideo();
    };
  }

  function tratarErroVideo() {
    tentativasErro++;
    if (tentativasErro <= listaDeVideos.length) {
      reproduzirProximoVideoReal();
    } else {
      exibirFallback();
    }
  }

  function exibirFallback() {
    const textoTooltipFallback =
      fallbackConfig.titulo || "Clique para conferir a oferta";
    const textoLegendaFallback =
      fallbackConfig.legenda || "Assista aos melhores garimpos em vídeo!";

    if (elementoLegenda) {
      elementoLegenda.textContent = textoLegendaFallback;
    }
    linkContainer.href = fallbackConfig.link || "#";
    linkContainer.title = textoTooltipFallback;

    // Garante que o src está sempre atualizado com o valor correto
    imgFallback.src = fallbackConfig.imagem;

    // Pausa o vídeo, oculta ele e mostra a imagem estática de fallback
    videoPlayer.pause();
    videoPlayer.style.display = "none";
    imgFallback.style.display = "block";

    // Imagem estática fica exatamente 2 segundos e chama o próximo vídeo
    if (temporizador) clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      reproduzirProximoVideoReal();
    }, 2000);
  }

  // Inicializa o ciclo chamando o primeiro vídeo
  reproduzirProximoVideoReal();
}
