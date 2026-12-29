/**
 * OpenTACOTable — Interactive Guided Platform Tour
 *
 * Pure Vanilla JS module updated for the redesigned 3-tab interface.
 */

import { icon } from './icons.js';
import { escapeHtml } from './utils.js';

const TOUR_STEPS = [
  {
    id: 'welcome',
    view: 'search',
    target: '#main-nav',
    placement: 'bottom',
    eyebrow: 'Bem-vindo',
    title: 'Conheça a nova OpenTACOTable',
    description:
      'Consulte, compare e monte planos alimentares com os 597 alimentos oficiais da Tabela TACO (NEPA/UNICAMP) — direto no navegador, sem cadastro.',
  },
  {
    id: 'search-bar',
    view: 'search',
    target: '#header-search-form',
    placement: 'bottom',
    eyebrow: 'Busca rápida',
    title: 'Pesquise qualquer alimento',
    description:
      'A busca ignora acentos e maiúsculas e aceita palavras parciais (ex.: "feijao carioca" ou "frango grelhado").',
  },
  {
    id: 'groups',
    view: 'search',
    target: '.group-sidebar',
    placement: 'right',
    eyebrow: 'Grupos alimentares',
    title: 'Filtre pelos 15 grupos da TACO',
    description:
      'Clique em um grupo alimentar na lateral esquerda para filtrar rapidamente a tabela central e combinar com o filtro de preparo.',
  },
  {
    id: 'detail-panel',
    view: 'search',
    target: '.search-detail-panel',
    placement: 'left',
    eyebrow: 'Rótulo nutricional',
    title: 'Ajuste a porção e veja os macros',
    description:
      'Clique em qualquer linha para ver o rótulo nutricional ao lado, alterar a quantidade em gramas, conferir a estimativa 4-4-9 ou enviar direto para um plano ou comparação.',
  },
  {
    id: 'compare',
    view: 'compare',
    target: '.compare-slots-row',
    placement: 'bottom',
    eyebrow: 'Comparação',
    title: 'Compare dois alimentos lado a lado',
    description:
      'Escolha o Alimento A e o Alimento B, ajuste as gramas e visualize as diferenças em barras divergentes neutras — além da tabela completa da TACO.',
  },
  {
    id: 'plans-sidebar',
    view: 'plan',
    target: '.plan-sidebar',
    placement: 'right',
    eyebrow: 'Planos salvos',
    title: 'Gerencie todos os seus planos',
    description:
      'Todos os planos salvos localmente ficam na lateral esquerda. Crie, pesquise, duplique ou exclua planos sem sair do editor.',
  },
  {
    id: 'meals',
    view: 'plan',
    target: '.meal-accordion-list',
    placement: 'top',
    eyebrow: 'Refeições',
    title: 'Edite refeições em segundos',
    description:
      'Clique em uma refeição para expandir, adicione alimentos e altere as gramas diretamente na lista — os totais atualizam instantaneamente.',
  },
  {
    id: 'summary',
    view: 'plan',
    target: '#plan-summary-area',
    placement: 'left',
    eyebrow: 'Total do dia',
    title: 'Acompanhe os totais e exporte PDF',
    description:
      'Veja o total calórico, macronutrientes, a estimativa 4-4-9 e a participação de cada refeição. Tudo fica salvo automaticamente e pode ser exportado em PDF.',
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
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  return el;
}

function renderStep() {
  const step = TOUR_STEPS[currentIndex];
  if (!step) {
    stopTour({ completed: true });
    return;
  }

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
      <button type="button" class="btn btn-ghost btn-icon" id="tour-close-btn" aria-label="Encerrar tour">${icon('x', { size: 16 })}</button>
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
        <button type="button" class="btn btn-primary btn-sm" id="tour-next-btn">${isLast ? 'Começar' : 'Próximo'}</button>
      </div>
    </div>
  `;

  popoverEl.querySelector('#tour-close-btn')?.addEventListener('click', () => stopTour({ completed: false }));
  popoverEl.querySelector('#tour-skip-btn')?.addEventListener('click', () => stopTour({ completed: false }));
  popoverEl.querySelector('#tour-prev-btn')?.addEventListener('click', goPrev);
  popoverEl.querySelector('#tour-next-btn')?.addEventListener('click', goNext);

  requestAnimationFrame(() => {
    const target = resolveTarget(step);
    if (target) {
      const rect = target.getBoundingClientRect();
      if (rect.top < 76 || rect.bottom > window.innerHeight - 20) {
        target.scrollIntoView({ behavior: 'smooth', block: rect.height > window.innerHeight * 0.55 ? 'start' : 'center' });
      }
    }

    positionElements(step);
    clearTimeout(repositionTimer);
    repositionTimer = setTimeout(() => {
      if (isActive) positionElements(step);
    }, 280);

    popoverEl.querySelector('#tour-next-btn')?.focus({ preventScroll: true });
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
  const isMobile = vw < 720;
  const target = resolveTarget(step);

  popoverEl.classList.toggle('tour-popover-mobile', isMobile);

  if (!target) {
    spotlightEl.classList.add('tour-spotlight-hidden');
    if (!isMobile) {
      popoverEl.style.top = '50%';
      popoverEl.style.left = '50%';
      popoverEl.style.transform = 'translate(-50%, -50%)';
    }
    return;
  }

  const pad = 6;
  const rawRect = target.getBoundingClientRect();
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

  popoverEl.style.transform = 'none';
  const popRect = popoverEl.getBoundingClientRect();
  const popW = popRect.width || 360;
  const popH = popRect.height || 220;
  const gap = 14;
  const margin = 16;

  let chosenTop = bottom + gap;
  let chosenLeft = left + width / 2 - popW / 2;

  if (step.placement === 'right' && right + gap + popW <= vw - margin) {
    chosenLeft = right + gap;
    chosenTop = top;
  } else if (step.placement === 'left' && left - gap - popW >= margin) {
    chosenLeft = left - gap - popW;
    chosenTop = top;
  } else if (step.placement === 'top' && top - gap - popH >= margin) {
    chosenTop = top - gap - popH;
  } else if (bottom + gap + popH > vh - margin && top - gap - popH >= margin) {
    chosenTop = top - gap - popH;
  }

  chosenLeft = Math.min(Math.max(margin, chosenLeft), vw - popW - margin);
  chosenTop = Math.min(Math.max(margin, chosenTop), vh - popH - margin);

  popoverEl.style.top = `${chosenTop}px`;
  popoverEl.style.left = `${chosenLeft}px`;
}
