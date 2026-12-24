/**
 * OpenTACOTable — Interactive Guided Platform Tour
 *
 * Pure Vanilla JS module (zero external dependencies) that spotlights
 * real UI elements across all views and guides new users through the
 * entire platform.
 */

import { escapeHtml } from './utils.js';

const TOUR_STEPS = [
  {
    id: 'welcome',
    view: 'search',
    target: '#main-nav',
    placement: 'bottom',
    eyebrow: 'Bem-vindo',
    title: 'Conheça a OpenTACOTable',
    description:
      'Uma plataforma gratuita para consultar, comparar alimentos e montar planos alimentares com os 597 alimentos oficiais da Tabela TACO (NEPA/UNICAMP) — sem cadastro e 100% no navegador.',
  },
  {
    id: 'search-bar',
    view: 'search',
    target: '#search-form',
    placement: 'bottom',
    eyebrow: 'Pesquisa',
    title: 'Busque qualquer alimento',
    description:
      'A busca é dinâmica, ignora maiúsculas e acentos e aceita palavras parciais (ex.: "frango grelhado" ou "feijao carioca"). Todos os dados vêm da base local TACO.',
  },
  {
    id: 'filters',
    view: 'search',
    target: '.filter-toolbar',
    placement: 'bottom',
    eyebrow: 'Filtros',
    title: 'Refine por grupo e preparo',
    description:
      'Filtre pelos 15 grupos alimentares e pelo modo de preparo (cru, cozido, grelhado, assado etc.) para diferenciar alimentos semelhantes. Alterne entre cards e tabela quando preferir.',
  },
  {
    id: 'results',
    view: 'search',
    target: '#search-results-area .food-card, #search-results-area .table-wrap',
    placement: 'top',
    eyebrow: 'Detalhes',
    title: 'Valores por 100 g e nutrientes completos',
    description:
      'Cada resultado exibe calorias, carboidratos, proteínas, lipídios e fibras por 100 g. Clique em "Detalhes" para ver todos os nutrientes disponíveis (minerais, vitaminas, ácidos graxos e aminoácidos) ou envie direto para comparação.',
  },
  {
    id: 'compare',
    view: 'compare',
    target: '.compare-selector-grid',
    placement: 'bottom',
    eyebrow: 'Comparação',
    title: 'Compare dois alimentos lado a lado',
    description:
      'Escolha o Alimento A e o Alimento B, ajuste as gramas de cada um ou compare por 100 g. As diferenças (A − B) são apresentadas de forma neutra, sem rotular um alimento como "mais saudável".',
  },
  {
    id: 'meals',
    view: 'plan',
    target: '#meals-list .meal-card',
    placement: 'top',
    eyebrow: 'Refeições',
    title: 'Monte e reorganize suas refeições',
    description:
      'As refeições ficam no topo do plano e as vazias começam recolhidas — use "Abrir" para acessar o formulário guiado: 1) busque e selecione um alimento da TACO, 2) informe a quantidade em gramas e 3) clique em "Adicionar à refeição". Renomeie, adicione, mova com as setas (↑/↓) e altere as gramas diretamente na tabela para recalcular na hora.',
  },
  {
    id: 'dashboard',
    view: 'plan',
    target: '#plan-totals-summary',
    placement: 'bottom',
    eyebrow: 'Resumo automático',
    title: 'Totais fixos e resumo ao final',
    description:
      'O resumo compacto de calorias, carboidratos, proteínas, lipídios e fibras fica fixo no topo enquanto você rola a página. Os gráficos e a tabela-resumo aparecem ao final e são ocultados enquanto não houver alimentos. Com dados ausentes, traços (Tr) ou reavaliação (*), os percentuais não são estimados como exatos.',
  },
  {
    id: 'person',
    view: 'plan',
    target: '.plan-person-details',
    placement: 'bottom',
    eyebrow: 'Planos Alimentares',
    title: 'Identifique a pessoa do plano',
    description:
      'Os dados da pessoa ficam em uma seção recolhível. O nome completo só é obrigatório para exportar o PDF — o plano é salvo automaticamente como rascunho desde o primeiro alimento. Idade, sexo, peso e altura são opcionais e a plataforma não calcula metas calóricas nem substitui avaliação clínica.',
  },
  {
    id: 'pdf',
    view: 'plan',
    target: '#export-pdf-btn',
    placement: 'bottom',
    eyebrow: 'Privacidade e PDF',
    title: 'Salve no navegador e exporte em PDF',
    description:
      'Seus planos são salvos automaticamente no LocalStorage deste navegador — nenhum dado pessoal sai do seu dispositivo. Exporte um PDF organizado a qualquer momento para guardar ou compartilhar.',
  },
  {
    id: 'saved',
    view: 'saved',
    target: '#view-saved .page-header',
    placement: 'bottom',
    eyebrow: 'Planos Salvos',
    title: 'Gerencie todos os seus planos',
    description:
      'Aqui você pode abrir, duplicar, exportar em PDF ou excluir planos salvos localmente. Dica: no rodapé, clique em "Sobre a base TACO" para consultar a referência oficial e a legenda dos símbolos (Tr, NA, *, Indisp.).',
  },
];

let isActive = false;
let currentIndex = 0;
let initialView = 'search';
let lastFocusedEl = null;
let rootEl = null;
let spotlightEl = null;
let popoverEl = null;
let repositionTimer = null;
let opts = {
  navigateTo: null,
  getCurrentView: null,
  closeMobileMenu: null,
  closeModal: null,
  focusSearch: null,
};

export function initTour(options = {}) {
  opts = { ...opts, ...options };
}

export function startTour() {
  if (isActive) return;

  if (typeof opts.closeModal === 'function') opts.closeModal();
  if (typeof opts.closeMobileMenu === 'function') opts.closeMobileMenu();

  initialView = typeof opts.getCurrentView === 'function' ? opts.getCurrentView() : 'search';
  lastFocusedEl = document.activeElement;
  currentIndex = 0;
  isActive = true;

  createOverlay();
  document.addEventListener('keydown', handleKeydown);
  window.addEventListener('resize', scheduleReposition);
  window.addEventListener('scroll', scheduleReposition, true);

  renderStep();
}

export function stopTour({ completed = false } = {}) {
  if (!isActive) return;
  isActive = false;

  clearTimeout(repositionTimer);
  document.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('resize', scheduleReposition);
  window.removeEventListener('scroll', scheduleReposition, true);

  if (rootEl) {
    rootEl.remove();
    rootEl = null;
    spotlightEl = null;
    popoverEl = null;
  }

  if (completed && typeof opts.navigateTo === 'function') {
    opts.navigateTo('search');
    setTimeout(() => {
      if (typeof opts.focusSearch === 'function') opts.focusSearch();
    }, 80);
  } else if (typeof opts.navigateTo === 'function' && initialView) {
    opts.navigateTo(initialView);
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      setTimeout(() => lastFocusedEl.focus(), 60);
    }
  }
}

function createOverlay() {
  rootEl = document.createElement('div');
  rootEl.id = 'tour-root';
  rootEl.className = 'tour-root';

  rootEl.innerHTML = `
    <div class="tour-blocker" aria-hidden="true"></div>
    <div class="tour-spotlight" id="tour-spotlight" aria-hidden="true"></div>
    <div
      class="tour-popover"
      id="tour-popover"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      aria-describedby="tour-description"
    ></div>
  `;

  document.body.appendChild(rootEl);
  spotlightEl = rootEl.querySelector('#tour-spotlight');
  popoverEl = rootEl.querySelector('#tour-popover');
}

function handleKeydown(e) {
  if (!isActive) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    stopTour({ completed: false });
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    goNext();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    goPrev();
  }
}

function goNext() {
  if (currentIndex >= TOUR_STEPS.length - 1) {
    stopTour({ completed: true });
    return;
  }
  currentIndex += 1;
  renderStep();
}

function goPrev() {
  if (currentIndex <= 0) return;
  currentIndex -= 1;
  renderStep();
}

function resolveTarget(step) {
  if (!step.target) return null;
  const el = document.querySelector(step.target);
  if (!el) return null;
  return step.targetClosest ? el.closest(step.targetClosest) || el : el;
}

function renderStep() {
  const step = TOUR_STEPS[currentIndex];
  if (!step) {
    stopTour({ completed: true });
    return;
  }

  // Navigate to the required view first
  if (typeof opts.navigateTo === 'function' && step.view) {
    opts.navigateTo(step.view);
  }

  const total = TOUR_STEPS.length;
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === total - 1;
  const progressPct = ((currentIndex + 1) / total) * 100;

  popoverEl.innerHTML = `
    <div class="tour-progress-bar" aria-hidden="true">
      <div class="tour-progress-fill" style="width:${progressPct.toFixed(1)}%"></div>
    </div>

    <div class="tour-header">
      <span class="tour-eyebrow">${escapeHtml(step.eyebrow)} · ${currentIndex + 1}/${total}</span>
      <button type="button" class="btn btn-ghost btn-icon tour-close-btn" id="tour-close-btn" aria-label="Encerrar tour">✕</button>
    </div>

    <h2 class="tour-title" id="tour-title">${escapeHtml(step.title)}</h2>
    <p class="tour-description" id="tour-description">${escapeHtml(step.description)}</p>

    <div class="tour-dots" aria-hidden="true">
      ${TOUR_STEPS.map((_, idx) => `<span class="tour-dot ${idx === currentIndex ? 'active' : idx < currentIndex ? 'done' : ''}"></span>`).join('')}
    </div>

    <div class="tour-footer">
      <button type="button" class="btn btn-ghost btn-sm" id="tour-skip-btn">${isLast ? 'Fechar' : 'Pular tour'}</button>
      <div class="tour-nav-actions">
        ${isFirst ? '' : '<button type="button" class="btn btn-secondary btn-sm" id="tour-prev-btn">Anterior</button>'}
        <button type="button" class="btn btn-primary btn-sm" id="tour-next-btn">${isLast ? 'Começar a usar' : 'Próximo'}</button>
      </div>
    </div>
  `;

  popoverEl.querySelector('#tour-close-btn')?.addEventListener('click', () => stopTour({ completed: false }));
  popoverEl.querySelector('#tour-skip-btn')?.addEventListener('click', () => stopTour({ completed: false }));
  popoverEl.querySelector('#tour-prev-btn')?.addEventListener('click', goPrev);
  popoverEl.querySelector('#tour-next-btn')?.addEventListener('click', goNext);

  // Give the view DOM one frame to render, then scroll & position spotlight
  requestAnimationFrame(() => {
    const target = resolveTarget(step);
    if (target) {
      const rect = target.getBoundingClientRect();
      const headerHeight = 82;
      const inView = rect.top >= headerHeight && rect.bottom <= window.innerHeight - 20;
      if (!inView) {
        const isTall = rect.height > window.innerHeight * 0.55;
        target.scrollIntoView({
          behavior: 'smooth',
          block: isTall ? 'start' : 'center',
        });
      }
    }

    positionElements(step);
    clearTimeout(repositionTimer);
    repositionTimer = setTimeout(() => {
      if (isActive) positionElements(step);
    }, 320);

    const focusBtn = popoverEl.querySelector('#tour-next-btn');
    focusBtn?.focus({ preventScroll: true });
  });
}

function scheduleReposition() {
  if (!isActive) return;
  clearTimeout(repositionTimer);
  repositionTimer = setTimeout(() => {
    if (isActive) positionElements(TOUR_STEPS[currentIndex]);
  }, 60);
}

function positionElements(step) {
  if (!spotlightEl || !popoverEl) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 680;
  const target = resolveTarget(step);

  // Reset mobile class cleanly
  popoverEl.classList.toggle('tour-popover-mobile', isMobile);

  if (!target) {
    // Graceful centered fallback if element isn't present
    spotlightEl.classList.add('tour-spotlight-hidden');
    if (!isMobile) {
      popoverEl.style.top = '50%';
      popoverEl.style.left = '50%';
      popoverEl.style.transform = 'translate(-50%, -50%)';
    } else {
      popoverEl.style.top = '';
      popoverEl.style.left = '';
      popoverEl.style.transform = '';
    }
    return;
  }

  const pad = 6;
  const rawRect = target.getBoundingClientRect();

  // Clamp very tall elements so the popover always fits nicely on screen
  const top = Math.max(8, rawRect.top - pad);
  const left = Math.max(8, rawRect.left - pad);
  const right = Math.min(vw - 8, rawRect.right + pad);
  const bottom = Math.min(vh - 8, rawRect.bottom + pad);
  const width = Math.max(24, right - left);
  const height = Math.max(24, bottom - top);

  spotlightEl.classList.remove('tour-spotlight-hidden');
  spotlightEl.style.top = `${top}px`;
  spotlightEl.style.left = `${left}px`;
  spotlightEl.style.width = `${width}px`;
  spotlightEl.style.height = `${height}px`;

  if (isMobile) {
    popoverEl.style.top = '';
    popoverEl.style.left = '';
    popoverEl.style.transform = '';
    return;
  }

  // Desktop popover measurement & collision-safe placement
  popoverEl.style.transform = 'none';
  const popRect = popoverEl.getBoundingClientRect();
  const popW = popRect.width || 360;
  const popH = popRect.height || 230;
  const gap = 14;
  const margin = 16;

  let chosenTop;
  let chosenLeft;

  const canPlaceBottom = bottom + gap + popH <= vh - margin;
  const canPlaceTop = top - gap - popH >= margin;
  const centerX = left + width / 2 - popW / 2;

  if (step.placement === 'top' && canPlaceTop) {
    chosenTop = top - gap - popH;
    chosenLeft = centerX;
  } else if (canPlaceBottom) {
    chosenTop = bottom + gap;
    chosenLeft = centerX;
  } else if (canPlaceTop) {
    chosenTop = top - gap - popH;
    chosenLeft = centerX;
  } else {
    // Target fills most of viewport: anchor cleanly near bottom-right inside screen
    chosenTop = Math.max(margin, vh - popH - margin);
    chosenLeft = Math.max(margin, vw - popW - margin);
  }

  chosenLeft = Math.min(Math.max(margin, chosenLeft), vw - popW - margin);
  chosenTop = Math.min(Math.max(margin, chosenTop), vh - popH - margin);

  popoverEl.style.top = `${chosenTop}px`;
  popoverEl.style.left = `${chosenLeft}px`;
}
