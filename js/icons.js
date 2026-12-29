/**
 * OpenTACOTable — Tabler Icons (https://tabler.io/icons) SVG Registry
 *
 * Inline outline SVGs matching Tabler Icons v3 specifications:
 * 24x24 viewBox, stroke-width 1.9, round caps & joins.
 * Zero external network dependencies — renders crisply offline and at any DPI.
 */

const TABLER_PATHS = {
  // Navigation & Actions
  'layout-grid':
    '<path d="M4 4m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M14 4m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M4 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M14 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" />',
  search:
    '<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M21 21l-6 -6" />',
  'arrows-left-right':
    '<path d="M21 17l-18 0" /><path d="M6 10l-3 -3l3 -3" /><path d="M3 7l18 0" /><path d="M18 20l3 -3l-3 -3" />',
  'clipboard-check':
    '<path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" /><path d="M9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z" /><path d="M9 14l2 2l4 -4" />',
  plus: '<path d="M12 5l0 14" /><path d="M5 12l14 0" />',
  x: '<path d="M18 6l-12 12" /><path d="M6 6l12 12" />',
  'arrow-up': '<path d="M12 5l0 14" /><path d="M18 11l-6 -6" /><path d="M6 11l6 -6" />',
  'arrow-down': '<path d="M12 5l0 14" /><path d="M18 13l-6 6" /><path d="M6 13l6 6" />',
  'chevron-down': '<path d="M6 9l6 6l6 -6" />',
  'chevron-right': '<path d="M9 6l6 6l-6 6" />',
  'caret-down-filled':
    '<path d="M18 9c.852 0 1.297 .986 .783 1.623l-.076 .084l-6 6a1 1 0 0 1 -1.32 .083l-.094 -.083l-6 -6l-.083 -.094l-.054 -.077l-.054 -.096l-.017 -.036l-.027 -.067l-.032 -.108l-.01 -.053l-.01 -.06l-.004 -.057v-.118l.005 -.058l.009 -.06l.01 -.052l.032 -.108l.027 -.067l.07 -.132l.065 -.09l.073 -.081l.094 -.083l.077 -.054l.096 -.054l.036 -.017l.067 -.027l.108 -.032l.053 -.01l.06 -.01l.057 -.004l12.059 -.002z" fill="currentColor" stroke="none" />',
  'caret-right-filled':
    '<path d="M9 6c0 -.852 .986 -1.297 1.623 -.783l.084 .076l6 6a1 1 0 0 1 .083 1.32l-.083 .094l-6 6l-.094 .083l-.077 .054l-.096 .054l-.036 .017l-.067 .027l-.108 .032l-.053 .01l-.06 .01l-.057 .004l-.059 .002l-.059 -.002l-.058 -.005l-.06 -.009l-.052 -.01l-.108 -.032l-.067 -.027l-.132 -.07l-.09 -.065l-.081 -.073l-.083 -.094l-.054 -.077l-.054 -.096l-.017 -.036l-.027 -.067l-.032 -.108l-.01 -.053l-.01 -.06l-.004 -.057v-12.059z" fill="currentColor" stroke="none" />',
  user: '<path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" /><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" />',
  'file-type-pdf':
    '<path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6" /><path d="M17 18h2" /><path d="M20 15h-3v6" /><path d="M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1z" />',
  copy: '<path d="M7 7m0 2.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z" /><path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1" />',
  trash:
    '<path d="M4 7l16 0" /><path d="M10 11l0 6" /><path d="M14 11l0 6" /><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" /><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />',
  'info-circle':
    '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" /><path d="M12 9h.01" /><path d="M11 12h1v4h1" />',
  'device-floppy':
    '<path d="M6 4h10l4 4v10a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2" /><path d="M12 14m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" /><path d="M14 4l0 4l-6 0l0 -4" />',
  'chart-bar':
    '<path d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z" /><path d="M4 20h14" />',
  'external-link':
    '<path d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6" /><path d="M11 13l9 -9" /><path d="M15 4h5v5" />',

  // Brand Icons
  'brand-github':
    '<path d="M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5" />',
  'brand-linkedin':
    '<path d="M8 11v5" /><path d="M8 8v.01" /><path d="M12 16v-5" /><path d="M16 16v-3a2 2 0 1 0 -4 0" /><path d="M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4z" />',

  // Food Group Icons (Tabler Icons)
  leaf: '<path d="M5 21c.5 -4.5 2.5 -8 7 -10" /><path d="M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3z" />',
  wheat:
    '<path d="M2 22l10 -10" /><path d="M16 8l-1.172 1.172a4 4 0 0 0 -.99 1.66l-.838 2.668l2.668 -.838a4 4 0 0 0 1.66 -.99l1.172 -1.172" /><path d="M13 5l-1.172 1.172a4 4 0 0 0 -.99 1.66l-.838 2.668l2.668 -.838a4 4 0 0 0 1.66 -.99l1.172 -1.172" /><path d="M19 11l-1.172 1.172a4 4 0 0 0 -.99 1.66l-.838 2.668l2.668 -.838a4 4 0 0 0 1.66 -.99l1.172 -1.172" /><path d="M9 9l1.172 -1.172a4 4 0 0 0 .99 -1.66l.838 -2.668l-2.668 .838a4 4 0 0 0 -1.66 .99l-1.172 1.172" /><path d="M6 12l1.172 -1.172a4 4 0 0 0 .99 -1.66l.838 -2.668l-2.668 .838a4 4 0 0 0 -1.66 .99l-1.172 1.172" /><path d="M15 15l-1.172 1.172a4 4 0 0 0 -1.66 .99l-.838 2.668l2.668 -.838a4 4 0 0 0 1.66 -.99l1.172 -1.172" />',
  apple:
    '<path d="M12 14m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M12 11v-6a2 2 0 0 1 2 -2h2v1a2 2 0 0 1 -2 2h-2" /><path d="M10 10.5c1.333 .667 2.667 .667 4 0" />',
  seedling:
    '<path d="M12 10a6 6 0 0 0 -6 -6h-3v2a6 6 0 0 0 6 6h3" /><path d="M12 14a6 6 0 0 1 6 -6h3v1a6 6 0 0 1 -6 6h-3" /><path d="M12 20l0 -10" />',
  meat: '<path d="M13.62 8.382l1.966 -1.967a2 2 0 1 1 3.414 -1.415a2 2 0 1 1 -1.413 3.414l-1.82 1.821" /><path d="M5.904 18.596c2.733 2.734 5.9 4 7.07 2.829c1.172 -1.172 -.094 -4.338 -2.828 -7.071c-2.733 -2.734 -5.9 -4 -7.07 -2.829c-1.172 1.172 .094 4.338 2.828 7.071z" /><path d="M7.5 16l1 1" /><path d="M12.975 21.425c3.905 -3.906 4.855 -9.288 2.121 -12.021c-2.733 -2.734 -8.115 -1.784 -12.02 2.121" />',
  egg: '<path d="M19 14.083c0 4.154 -2.966 6.74 -7 6.917c-4.2 0 -7 -2.763 -7 -6.917c0 -5.538 3.5 -11.09 7 -11.083c3.5 .007 7 5.545 7 11.083z" />',
  milk: '<path d="M8 6h8v-2a1 1 0 0 0 -1 -1h-6a1 1 0 0 0 -1 1v2z" /><path d="M16 6l1.094 1.759a6 6 0 0 1 .906 3.17v8.071a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-8.071a6 6 0 0 1 .906 -3.17l1.094 -1.759" /><path d="M12 16m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" /><path d="M10 10h4" />',
  fish: '<path d="M16.69 7.44a6.973 6.973 0 0 0 -1.69 4.56c0 1.747 .64 3.345 1.699 4.571" /><path d="M2 9.504c7.715 8.647 14.75 10.265 20 2.498c-5.25 -7.761 -12.285 -6.142 -20 2.504" /><path d="M18 11v.01" /><path d="M11.5 10.5c-.667 1 -.667 2 0 3" />',
  cup: '<path d="M5 11h14v-3h-14z" /><path d="M17.5 11l-1.5 10h-8l-1.5 -10" /><path d="M6 8v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1" /><path d="M15 5l1 -2" />',
  droplet:
    '<path d="M7.502 19.423c2.602 2.105 6.395 2.105 8.996 0c2.602 -2.105 3.262 -5.708 1.566 -8.546l-4.89 -7.26c-.42 -.625 -1.287 -.803 -1.936 -.397a1.376 1.376 0 0 0 -.41 .397l-4.893 7.26c-1.695 2.838 -1.035 6.441 1.567 8.546z" />',
  grain:
    '<path d="M4.5 9.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M9.5 4.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M9.5 14.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M4.5 19.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M14.5 9.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M19.5 4.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M14.5 19.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M19.5 14.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />',
  candy:
    '<path d="M7.05 11.293l4.243 -4.243a2 2 0 0 1 2.828 0l2.829 2.83a2 2 0 0 1 0 2.828l-4.243 4.243a2 2 0 0 1 -2.828 0l-2.829 -2.831a2 2 0 0 1 0 -2.828z" /><path d="M16.243 9.172l3.086 -.772a1.5 1.5 0 0 0 .697 -2.516l-2.216 -2.217a1.5 1.5 0 0 0 -2.44 .47l-1.248 2.913" /><path d="M9.172 16.243l-.772 3.086a1.5 1.5 0 0 1 -2.516 .697l-2.217 -2.216a1.5 1.5 0 0 1 .47 -2.44l2.913 -1.248" />',
  soup: '<path d="M4 11h16a1 1 0 0 1 1 1v.5c0 1.5 -2.517 5.573 -4 6.5v1a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-1c-1.687 -1.054 -4 -5 -4 -6.5v-.5a1 1 0 0 1 1 -1z" /><path d="M12 4a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2" /><path d="M16 4a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2" /><path d="M8 4a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2" />',
  package:
    '<path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" />',
  'tools-kitchen-2':
    '<path d="M19 3v12h-5c-.023 -3.681 .184 -7.406 5 -12zm0 12v6h-1v-3m-10 -14v17m-3 -17v3a3 3 0 1 0 6 0v-3" />',
  bean: '<path d="M14.5 4.2c-2.6 0 -4.2 1.8 -5.3 4.3c-.8 1.9 -2.5 2.4 -4 3.4c-1.9 1.3 -2.6 4 -.9 6.2c1.9 2.4 5.9 2.5 9.1 .7c4.2 -2.3 6.6 -7.6 5.2 -11.4c-.7 -2 -2.1 -3.2 -4.1 -3.2z" /><path d="M11 10.5c-.5 1.2 -1.2 2 -2.2 2.5" />',
};

/**
 * Returns an inline Tabler Icon SVG string.
 */
export function icon(name, { size = 18, strokeWidth = 1.9, className = '' } = {}) {
  const paths = TABLER_PATHS[name] || TABLER_PATHS['info-circle'];
  const cls = className ? ` class="${className}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${cls} aria-hidden="true">${paths}</svg>`;
}

/**
 * Preferred sidebar order matching the new OpenTACOTable interface mockup.
 */
export const CATEGORY_DISPLAY_ORDER = [
  'Cereais e derivados',
  'Verduras, hortaliças e derivados',
  'Frutas e derivados',
  'Leguminosas e derivados',
  'Carnes e derivados',
  'Leite e derivados',
  'Pescados e frutos do mar',
  'Bebidas (alcoólicas e não alcoólicas)',
  'Ovos e derivados',
  'Gorduras e óleos',
  'Nozes e sementes',
  'Produtos açucarados',
  'Alimentos preparados',
  'Outros alimentos industrializados',
  'Miscelâneas',
];

export const CATEGORY_META = {
  'Cereais e derivados': {
    short: 'Cereais',
    icon: 'wheat',
    bg: '#FEF0C4',
    fg: '#96650D',
  },
  'Verduras, hortaliças e derivados': {
    short: 'Verduras e hortaliças',
    icon: 'leaf',
    bg: '#DDF2E3',
    fg: '#215A3E',
  },
  'Frutas e derivados': {
    short: 'Frutas',
    icon: 'apple',
    bg: '#FCE5EB',
    fg: '#A23552',
  },
  'Leguminosas e derivados': {
    short: 'Leguminosas',
    icon: 'bean',
    bg: '#FBE4D8',
    fg: '#9F472B',
  },
  'Carnes e derivados': {
    short: 'Carnes',
    icon: 'meat',
    bg: '#FCE5E1',
    fg: '#9A3B2D',
  },
  'Leite e derivados': {
    short: 'Leite e derivados',
    icon: 'milk',
    bg: '#E5EEF7',
    fg: '#335B82',
  },
  'Pescados e frutos do mar': {
    short: 'Pescados',
    icon: 'fish',
    bg: '#DFF2F2',
    fg: '#20686A',
  },
  'Bebidas (alcoólicas e não alcoólicas)': {
    short: 'Bebidas',
    icon: 'cup',
    bg: '#ECE9F8',
    fg: '#53458A',
  },
  'Ovos e derivados': {
    short: 'Ovos',
    icon: 'egg',
    bg: '#FDF3CF',
    fg: '#946812',
  },
  'Gorduras e óleos': {
    short: 'Gorduras e óleos',
    icon: 'droplet',
    bg: '#FBF1C6',
    fg: '#83660E',
  },
  'Nozes e sementes': {
    short: 'Nozes e sementes',
    icon: 'grain',
    bg: '#F2E9DC',
    fg: '#73532D',
  },
  'Produtos açucarados': {
    short: 'Açucarados',
    icon: 'candy',
    bg: '#FAE6F0',
    fg: '#913862',
  },
  'Alimentos preparados': {
    short: 'Preparados',
    icon: 'soup',
    bg: '#E4F0E7',
    fg: '#2E5E42',
  },
  'Outros alimentos industrializados': {
    short: 'Industrializados',
    icon: 'package',
    bg: '#ECEFED',
    fg: '#4E5852',
  },
  Miscelâneas: {
    short: 'Miscelâneas',
    icon: 'tools-kitchen-2',
    bg: '#EEF1EF',
    fg: '#4C5A52',
  },
};

export function getCategoryMeta(category) {
  return (
    CATEGORY_META[category] || {
      short: category || 'Outros',
      icon: 'tools-kitchen-2',
      bg: '#EEF1EF',
      fg: '#4C5A52',
    }
  );
}

/**
 * Renders the pastel rounded-square icon chip shown next to every food item.
 */
export function foodIconChip(category, size = 'md') {
  const meta = getCategoryMeta(category);
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;
  return `<span class="food-icon-chip food-icon-chip-${size}" style="background:${meta.bg};color:${meta.fg};" title="${category || ''}">${icon(meta.icon, { size: iconSize, strokeWidth: 1.85 })}</span>`;
}
