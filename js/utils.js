/**
 * OpenTACOTable — Shared utilities & nutrient catalog
 */

export const SPECIAL_VALUE_LABELS = {
  Tr: { short: 'Tr', label: 'Traço', description: 'Abaixo do limite de quantificação.' },
  NA: { short: 'NA', label: 'Não aplicável', description: 'Não se aplica a este alimento.' },
  '*': { short: '*', label: 'Em reavaliação', description: 'Valor em reavaliação na publicação original da TACO.' },
  missing: { short: 'Indisp.', label: 'Não analisado', description: 'Não determinado ou indisponível na TACO.' },
};

export const NUTRIENT_GROUPS = [
  {
    id: 'basic',
    title: 'Composição básica',
    nutrients: [
      { key: 'energy_kcal', label: 'Energia (kcal)', short: 'Calorias', unit: 'kcal', decimals: 1 },
      { key: 'energy_kj', label: 'Energia (kJ)', short: 'kJ', unit: 'kJ', decimals: 0 },
      { key: 'humidity_pct', label: 'Umidade', short: 'Umidade', unit: '%', decimals: 1 },
      { key: 'ash_g', label: 'Cinzas', short: 'Cinzas', unit: 'g', decimals: 2 },
    ],
  },
  {
    id: 'macros',
    title: 'Macronutrientes',
    nutrients: [
      { key: 'carbohydrates_g', label: 'Carboidratos', short: 'Carboidratos', unit: 'g', decimals: 1 },
      { key: 'protein_g', label: 'Proteínas', short: 'Proteínas', unit: 'g', decimals: 1 },
      { key: 'lipids_g', label: 'Lipídios totais', short: 'Lipídios', unit: 'g', decimals: 1 },
      { key: 'fiber_g', label: 'Fibra alimentar', short: 'Fibras', unit: 'g', decimals: 1 },
      { key: 'cholesterol_mg', label: 'Colesterol', short: 'Colesterol', unit: 'mg', decimals: 1 },
    ],
  },
  {
    id: 'minerals',
    title: 'Minerais',
    nutrients: [
      { key: 'calcium_mg', label: 'Cálcio', unit: 'mg', decimals: 1 },
      { key: 'magnesium_mg', label: 'Magnésio', unit: 'mg', decimals: 1 },
      { key: 'manganese_mg', label: 'Manganês', unit: 'mg', decimals: 2 },
      { key: 'phosphorus_mg', label: 'Fósforo', unit: 'mg', decimals: 1 },
      { key: 'iron_mg', label: 'Ferro', unit: 'mg', decimals: 2 },
      { key: 'sodium_mg', label: 'Sódio', unit: 'mg', decimals: 1 },
      { key: 'potassium_mg', label: 'Potássio', unit: 'mg', decimals: 1 },
      { key: 'copper_mg', label: 'Cobre', unit: 'mg', decimals: 2 },
      { key: 'zinc_mg', label: 'Zinco', unit: 'mg', decimals: 2 },
    ],
  },
  {
    id: 'vitamins',
    title: 'Vitaminas',
    nutrients: [
      { key: 'retinol_mcg', label: 'Retinol', unit: 'µg', decimals: 1 },
      { key: 're_mcg', label: 'RE (Equiv. de retinol)', unit: 'µg', decimals: 1 },
      { key: 'rae_mcg', label: 'RAE (Equiv. ativ. retinol)', unit: 'µg', decimals: 1 },
      { key: 'thiamine_mg', label: 'Tiamina (Vitamina B1)', unit: 'mg', decimals: 2 },
      { key: 'riboflavin_mg', label: 'Riboflavina (Vitamina B2)', unit: 'mg', decimals: 2 },
      { key: 'pyridoxine_mg', label: 'Piridoxina (Vitamina B6)', unit: 'mg', decimals: 2 },
      { key: 'niacin_mg', label: 'Niacina (Vitamina B3)', unit: 'mg', decimals: 2 },
      { key: 'vitamin_c_mg', label: 'Vitamina C', unit: 'mg', decimals: 1 },
    ],
  },
  {
    id: 'fatty_acids',
    title: 'Ácidos graxos',
    optional: true,
    nutrients: [
      { key: 'saturated_g', label: 'Gorduras saturadas', unit: 'g', decimals: 2 },
      { key: 'monounsaturated_g', label: 'Monoinsaturados', unit: 'g', decimals: 2 },
      { key: 'polyunsaturated_g', label: 'Poli-insaturados', unit: 'g', decimals: 2 },
      { key: 'c12_0_g', label: 'Láurico (12:0)', unit: 'g', decimals: 2 },
      { key: 'c14_0_g', label: 'Mirístico (14:0)', unit: 'g', decimals: 2 },
      { key: 'c16_0_g', label: 'Palmítico (16:0)', unit: 'g', decimals: 2 },
      { key: 'c18_0_g', label: 'Esteárico (18:0)', unit: 'g', decimals: 2 },
      { key: 'c20_0_g', label: 'Araquídico (20:0)', unit: 'g', decimals: 2 },
      { key: 'c22_0_g', label: 'Behênico (22:0)', unit: 'g', decimals: 2 },
      { key: 'c24_0_g', label: 'Lignocérico (24:0)', unit: 'g', decimals: 2 },
      { key: 'c14_1_g', label: 'Miristoleico (14:1)', unit: 'g', decimals: 2 },
      { key: 'c16_1_g', label: 'Palmitoleico (16:1)', unit: 'g', decimals: 2 },
      { key: 'c18_1_g', label: 'Oleico (18:1)', unit: 'g', decimals: 2 },
      { key: 'c20_1_g', label: 'Eicosenoico (20:1)', unit: 'g', decimals: 2 },
      { key: 'c18_2n6_g', label: 'Linoleico (18:2 n-6)', unit: 'g', decimals: 2 },
      { key: 'c18_3n3_g', label: 'Alfa-linolênico (18:3 n-3)', unit: 'g', decimals: 2 },
      { key: 'c20_4_g', label: 'Araquidônico (20:4)', unit: 'g', decimals: 2 },
      { key: 'c20_5_g', label: 'EPA (20:5)', unit: 'g', decimals: 2 },
      { key: 'c22_5_g', label: 'DPA (22:5)', unit: 'g', decimals: 2 },
      { key: 'c22_6_g', label: 'DHA (22:6)', unit: 'g', decimals: 2 },
      { key: 'c18_1t_g', label: 'Trans (18:1t)', unit: 'g', decimals: 2 },
      { key: 'c18_2t_g', label: 'Trans (18:2t)', unit: 'g', decimals: 2 },
    ],
  },
  {
    id: 'amino_acids',
    title: 'Aminoácidos',
    optional: true,
    nutrients: [
      { key: 'tryptophan_g', label: 'Triptofano', unit: 'g', decimals: 3 },
      { key: 'threonine_g', label: 'Treonina', unit: 'g', decimals: 3 },
      { key: 'isoleucine_g', label: 'Isoleucina', unit: 'g', decimals: 3 },
      { key: 'leucine_g', label: 'Leucina', unit: 'g', decimals: 3 },
      { key: 'lysine_g', label: 'Lisina', unit: 'g', decimals: 3 },
      { key: 'methionine_g', label: 'Metionina', unit: 'g', decimals: 3 },
      { key: 'cystine_g', label: 'Cistina', unit: 'g', decimals: 3 },
      { key: 'phenylalanine_g', label: 'Fenilalanina', unit: 'g', decimals: 3 },
      { key: 'tyrosine_g', label: 'Tirosina', unit: 'g', decimals: 3 },
      { key: 'valine_g', label: 'Valina', unit: 'g', decimals: 3 },
      { key: 'arginine_g', label: 'Arginina', unit: 'g', decimals: 3 },
      { key: 'histidine_g', label: 'Histidina', unit: 'g', decimals: 3 },
      { key: 'alanine_g', label: 'Alanina', unit: 'g', decimals: 3 },
      { key: 'aspartic_acid_g', label: 'Ácido aspártico', unit: 'g', decimals: 3 },
      { key: 'glutamic_acid_g', label: 'Ácido glutâmico', unit: 'g', decimals: 3 },
      { key: 'glycine_g', label: 'Glicina', unit: 'g', decimals: 3 },
      { key: 'proline_g', label: 'Prolina', unit: 'g', decimals: 3 },
      { key: 'serine_g', label: 'Serina', unit: 'g', decimals: 3 },
    ],
  },
];

export const CORE_SUMMARY_KEYS = [
  'energy_kcal',
  'carbohydrates_g',
  'protein_g',
  'lipids_g',
  'fiber_g',
];

export const ALL_NUTRIENT_META = NUTRIENT_GROUPS.reduce((acc, group) => {
  for (const n of group.nutrients) {
    acc[n.key] = { ...n, groupId: group.id, groupTitle: group.title };
  }
  return acc;
}, {});

export function normalizeText(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNumber(value, decimals = 1) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  // Avoid displaying "-0,0"
  const rounded = Number(value.toFixed(decimals));
  const safeVal = Object.is(rounded, -0) ? 0 : rounded;
  return safeVal.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formats a raw TACO value (number | 'Tr' | 'NA' | '*' | null | undefined) for plain text / PDF.
 */
export function formatRawValueText(val, unit = '', decimals = 1) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return unit ? `${formatNumber(val, decimals)} ${unit}` : formatNumber(val, decimals);
  }
  if (val === 'Tr') return 'Tr';
  if (val === 'NA') return 'NA';
  if (val === '*') return '*';
  return 'Indisp.';
}

/**
 * Formats a raw TACO value as clean HTML, preserving special value badges.
 */
export function formatRawValueHtml(val, unit = '', decimals = 1) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    const numStr = formatNumber(val, decimals);
    return unit ? `${numStr} <span class="unit">${escapeHtml(unit)}</span>` : numStr;
  }
  if (val === 'Tr') {
    return `<span class="badge-special" title="${escapeHtml(SPECIAL_VALUE_LABELS.Tr.description)}">Tr</span>`;
  }
  if (val === 'NA') {
    return `<span class="badge-special" title="${escapeHtml(SPECIAL_VALUE_LABELS.NA.description)}">NA</span>`;
  }
  if (val === '*') {
    return `<span class="badge-special badge-warn" title="${escapeHtml(SPECIAL_VALUE_LABELS['*'].description)}">*</span>`;
  }
  return `<span class="badge-special" title="${escapeHtml(SPECIAL_VALUE_LABELS.missing.description)}">Indisp.</span>`;
}

/**
 * Formats a calculated nutrient result object from nutrition-calculator.js as plain text.
 */
export function formatCalcValueText(result, unit = '', decimals = 1) {
  if (!result) return 'Indisp.';
  if (result.status === 'numeric' || result.status === 'partial') {
    const num = formatNumber(result.value, decimals);
    const suffix = result.status === 'partial' ? '*' : '';
    return unit ? `${num} ${unit}${suffix}` : `${num}${suffix}`;
  }
  if (result.status === 'trace') return 'Tr';
  if (result.status === 'na') return 'NA';
  if (result.status === 'reevaluation') return '*';
  return 'Indisp.';
}

/**
 * Builds a concise tooltip explaining any incomplete/special contributions in a summed result.
 */
export function describeCalcStatus(result) {
  if (!result) return 'Dados indisponíveis.';
  const parts = [];
  if (result.missingCount > 0) {
    parts.push(`${result.missingCount} item(ns) sem análise`);
  }
  if (result.reevaluationCount > 0) {
    parts.push(`${result.reevaluationCount} item(ns) em reavaliação (*)`);
  }
  if (result.traceCount > 0) {
    parts.push(`${result.traceCount} item(ns) com traço (Tr)`);
  }
  if (result.naCount > 0) {
    parts.push(`${result.naCount} item(ns) não aplicável (NA)`);
  }
  if (parts.length === 0) return 'Cálculo completo com valores numéricos da TACO.';
  if (result.status === 'partial') {
    return `Soma parcial (${parts.join(', ')}).`;
  }
  return parts.join(', ') + '.';
}

export function formatCalcValueHtml(result, unit = '', decimals = 1) {
  if (!result) {
    return `<span class="badge-special" title="Dados indisponíveis">Indisp.</span>`;
  }
  const title = escapeHtml(describeCalcStatus(result));
  if (result.status === 'numeric') {
    const num = formatNumber(result.value, decimals);
    return unit ? `${num} ${escapeHtml(unit)}` : num;
  }
  if (result.status === 'partial') {
    const num = formatNumber(result.value, decimals);
    const txt = unit ? `${num} ${escapeHtml(unit)}` : num;
    return `<span title="${title}">${txt} <span class="badge-special badge-warn">parcial</span></span>`;
  }
  if (result.status === 'trace') {
    return `<span class="badge-special" title="${title}">Tr</span>`;
  }
  if (result.status === 'na') {
    return `<span class="badge-special" title="${title}">NA</span>`;
  }
  if (result.status === 'reevaluation') {
    return `<span class="badge-special badge-warn" title="${title}">*</span>`;
  }
  return `<span class="badge-special" title="${title}">Indisp.</span>`;
}

export function formatDateTimeBR(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }) + ' às ' + d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateBR(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function debounce(fn, delay = 140) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function parseGrams(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? raw : 0;
  }
  const normalized = String(raw ?? '').replace(',', '.').trim();
  if (!normalized) return 0;
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function showToast(message, type = 'info', duration = 3400) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
    setTimeout(() => toast.remove(), 200);
  }, duration);
}

export function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
