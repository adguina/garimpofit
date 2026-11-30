/**
 * Lógica do Carrossel Adaptativo de Publicidade (3 itens visíveis + Autoplay de 3s)
 */
document.addEventListener("DOMContentLoaded", () => {
  initCarousel();
});

async function initCarousel() {
  const track = document.getElementById("carousel-track");
  const btnPrev = document.getElementById("carousel-prev");
  const btnNext = document.getElementById("carousel-next");
  const carouselSection = document.getElementById("carousel-section");

  if (!track || !btnPrev || !btnNext) return;

  let pubList = [];

  try {
    const response = await fetch("data/publicidade.json");
    if (response.ok) {
      pubList = await response.json();
    }
  } catch (error) {
    console.warn(
      "Não foi possível carregar o publicidade.json. Usando padrão vazio.",
    );
  }

  // Se não houver publicidade cadastrada no JSON, oculta a seção do carrossel
  if (!pubList || pubList.length === 0) {
    if (carouselSection) carouselSection.style.display = "none";
    return;
  }

  if (carouselSection) carouselSection.style.display = "flex";

  // Renderiza os itens no track
  track.innerHTML = pubList
    .map((pub) => {
      const nomeImg = `${pub.slot}.${pub.extensao || "webp"}`;
      const tituloPub = pub.titulo || "";

      return `
      <div class="carousel-item">
        <a href="${pub.link || "#"}" target="_blank" rel="noopener noreferrer">
          <img src="imgsistema/${nomeImg}" alt="${tituloPub || "Publicidade"}" onerror="this.src='https://placehold.co/380x160/1e293b/eab308?text=${pub.slot}'">
          ${
            tituloPub
              ? `
          <div class="carousel-overlay">
            <span class="carousel-title">${tituloPub}</span>
          </div>`
              : ""
          }
        </a>
      </div>
    `;
    })
    .join("");

  let currentIndex = 0;
  const items = track.querySelectorAll(".carousel-item");
  const totalItems = items.length;
  let autoplayTimer = null;

  function getVisibleCount() {
    if (window.innerWidth <= 768) return 1;
    if (window.innerWidth <= 1024) return 2;
    return 3;
  }

  function updateCarousel() {
    const visibleCount = getVisibleCount();
    const maxIndex = Math.max(0, totalItems - visibleCount);

    if (currentIndex > maxIndex) {
      currentIndex = maxIndex;
    }

    const itemWidth = items[0] ? items[0].getBoundingClientRect().width : 0;
    const gap = 16;
    const offset = currentIndex * (itemWidth + gap);

    track.style.transform = `translateX(-${offset}px)`;

    btnPrev.disabled = currentIndex === 0;
    btnNext.disabled = currentIndex >= maxIndex;

    if (totalItems <= visibleCount) {
      btnPrev.style.display = "none";
      btnNext.style.display = "none";
    } else {
      btnPrev.style.display = "flex";
      btnNext.style.display = "flex";
    }
  }

  function nextSlide() {
    const visibleCount = getVisibleCount();
    const maxIndex = Math.max(0, totalItems - visibleCount);

    if (currentIndex < maxIndex) {
      currentIndex++;
    } else {
      currentIndex = 0; // Volta para o início ao chegar no fim
    }
    updateCarousel();
  }

  function startAutoplay() {
    stopAutoplay();
    autoplayTimer = setInterval(nextSlide, 3000); // Roda a cada 3 segundos
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  btnPrev.addEventListener("click", () => {
    if (currentIndex > 0) {
      currentIndex--;
      updateCarousel();
    } else {
      // Se estiver no início e clicar para trás, vai para o último
      const visibleCount = getVisibleCount();
      currentIndex = Math.max(0, totalItems - visibleCount);
      updateCarousel();
    }
    stopAutoplay();
    startAutoplay();
  });

  btnNext.addEventListener("click", () => {
    nextSlide();
    stopAutoplay();
    startAutoplay();
  });

  // Pausa o autoplay quando o mouse estiver em cima do carrossel
  if (carouselSection) {
    carouselSection.addEventListener("mouseenter", stopAutoplay);
    carouselSection.addEventListener("mouseleave", startAutoplay);
  }

  window.addEventListener("resize", () => {
    updateCarousel();
  });

  updateCarousel();
  startAutoplay(); // Inicia o temporizador automático
}
