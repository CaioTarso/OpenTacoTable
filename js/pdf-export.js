/**
 * OpenTACOTable — Styled Multi-Page PDF Exporter
 *
 * Uses jsPDF + jsPDF-AutoTable (loaded via CDN in index.html).
 * Preserves special/missing TACO markers — never exports missing values as zero.
 */

import { calculateMealPlan } from './nutrition-calculator.js';
import {
  describeCalcStatus,
  formatCalcValueText,
  formatDateBR,
  formatNumber,
  normalizeText,
} from './utils.js';

const BRAND_GREEN = [40, 107, 67]; // #286B43
const LIGHT_GREEN = [216, 240, 220]; // #D8F0DC
const SOFT_BG = [247, 249, 247]; // #F7F9F7
const BORDER = [227, 235, 228]; // #E3EBE4
const TEXT_MAIN = [38, 51, 42]; // #26332A
const TEXT_MUTED = [100, 112, 103]; // #647067

export function exportPlanToPdf(plan, getFoodById) {
  if (typeof window === 'undefined' || !window.jspdf || !window.jspdf.jsPDF) {
    return {
      ok: false,
      error: 'A biblioteca de geração de PDF (jsPDF) não pôde ser carregada. Verifique sua conexão e recarregue a página.',
    };
  }

  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    const contentWidth = pageWidth - margin * 2;
    const generatedAt = formatDateBR(new Date());

    const calc = calculateMealPlan(plan, getFoodById);
    const person = plan.person || {};
    const personName = (person.name || 'Plano alimentar').trim();

    /* ---------------- Header Banner ---------------- */
    doc.setFillColor(...BRAND_GREEN);
    doc.rect(0, 0, pageWidth, 30, 'F');

    // Logo badge
    doc.setFillColor(139, 207, 155);
    doc.roundedRect(margin, 8, 12, 12, 2.5, 2.5, 'F');
    doc.setTextColor(...BRAND_GREEN);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('T', margin + 6, 15.8, { align: 'center' });

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('OpenTACOTable', margin + 15.5, 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...LIGHT_GREEN);
    doc.text('Plano Alimentar Personalizado', margin + 15.5, 19.5);

    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`Gerado em ${generatedAt}`, pageWidth - margin, 13.5, { align: 'right' });
    doc.setTextColor(...LIGHT_GREEN);
    doc.text('Base oficial: TACO / NEPA-UNICAMP', pageWidth - margin, 19.5, { align: 'right' });

    let y = 39;

    /* ---------------- Person Details Box ---------------- */
    doc.setFillColor(...SOFT_BG);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(margin, y, contentWidth, 24, 2.5, 2.5, 'FD');

    doc.setTextColor(...BRAND_GREEN);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('DADOS DA PESSOA', margin + 5, y + 6.5);

    doc.setTextColor(...TEXT_MAIN);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(personName, margin + 5, y + 13.5);

    const metaParts = [];
    if (person.age !== '' && person.age !== null && person.age !== undefined) {
      metaParts.push(`Idade: ${person.age} anos`);
    }
    if (person.sex) metaParts.push(`Sexo: ${person.sex}`);
    if (person.weightKg !== '' && person.weightKg !== null && person.weightKg !== undefined) {
      metaParts.push(`Peso: ${person.weightKg} kg`);
    }
    if (person.heightCm !== '' && person.heightCm !== null && person.heightCm !== undefined) {
      metaParts.push(`Altura: ${person.heightCm} cm`);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      metaParts.length > 0 ? metaParts.join('   ·   ') : 'Dados antropométricos opcionais não informados.',
      margin + 5,
      y + 19.5
    );

    y += 30;

    if (person.notes && person.notes.trim()) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...BRAND_GREEN);
      doc.text('OBSERVAÇÕES:', margin, y + 2);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...TEXT_MAIN);
      const noteLines = doc.splitTextToSize(person.notes.trim(), contentWidth - 26);
      doc.text(noteLines, margin + 26, y + 2);
      y += Math.max(7, noteLines.length * 4.2 + 3);
    }

    /* ---------------- Daily Nutritional Summary Cards ---------------- */
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...BRAND_GREEN);
    doc.text('Resumo Nutricional Diário', margin, y + 3);
    y += 6.5;

    const summaryCards = [
      { label: 'Calorias', res: calc.totals.energy_kcal, unit: 'kcal', dec: 1, dark: true },
      { label: 'Carboidratos', res: calc.totals.carbohydrates_g, unit: 'g', dec: 1 },
      { label: 'Proteínas', res: calc.totals.protein_g, unit: 'g', dec: 1 },
      { label: 'Lipídios', res: calc.totals.lipids_g, unit: 'g', dec: 1 },
      { label: 'Fibras', res: calc.totals.fiber_g, unit: 'g', dec: 1 },
    ];

    const gap = 3;
    const cardW = (contentWidth - gap * 4) / 5;
    summaryCards.forEach((c, i) => {
      const cx = margin + i * (cardW + gap);
      if (c.dark) {
        doc.setFillColor(...BRAND_GREEN);
        doc.setDrawColor(...BRAND_GREEN);
      } else {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...BORDER);
      }
      doc.roundedRect(cx, y, cardW, 17, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...(c.dark ? LIGHT_GREEN : TEXT_MUTED));
      doc.text(c.label.toUpperCase(), cx + cardW / 2, y + 5.8, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.2);
      doc.setTextColor(...(c.dark ? [255, 255, 255] : TEXT_MAIN));
      doc.text(formatCalcValueText(c.res, c.unit, c.dec), cx + cardW / 2, y + 12.6, { align: 'center' });
    });

    y += 22;

    // Warn transparently if any daily total is partial/unavailable
    const incompleteNotes = summaryCards
      .filter((c) => c.res.status !== 'numeric')
      .map((c) => `${c.label}: ${describeCalcStatus(c.res)}`);
    if (incompleteNotes.length > 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.4);
      doc.setTextColor(122, 84, 16);
      const warnLines = doc.splitTextToSize(
        `Nota sobre dados incompletos (* = soma parcial): ${incompleteNotes.join(' | ')}`,
        contentWidth
      );
      doc.text(warnLines, margin, y);
      y += warnLines.length * 3.6 + 3;
    }

    /* ---------------- Meals Tables ---------------- */
    for (const mealRes of calc.meals) {
      if (y > pageHeight - 46) {
        doc.addPage();
        y = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...BRAND_GREEN);
      doc.text(mealRes.meal.name, margin, y + 3.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(
        `${mealRes.items.length} ${mealRes.items.length === 1 ? 'alimento' : 'alimentos'} · Total: ${formatCalcValueText(mealRes.totals.energy_kcal, 'kcal', 1)}`,
        pageWidth - margin,
        y + 3.5,
        { align: 'right' }
      );
      y += 6;

      if (mealRes.items.length === 0) {
        doc.setFillColor(...SOFT_BG);
        doc.setDrawColor(...BORDER);
        doc.roundedRect(margin, y, contentWidth, 9, 1.5, 1.5, 'FD');
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.2);
        doc.setTextColor(...TEXT_MUTED);
        doc.text('Nenhum alimento cadastrado nesta refeição.', margin + 4, y + 5.8);
        y += 14;
        continue;
      }

      const bodyRows = mealRes.items.map((itRes) => {
        const f = itRes.food;
        const n = itRes.nutrients;
        return [
          f ? f.name : 'Alimento não encontrado na base TACO',
          `${formatNumber(itRes.item.grams, 0)} g`,
          n ? formatCalcValueText(n.energy_kcal, '', 1) : 'Indisp.',
          n ? formatCalcValueText(n.carbohydrates_g, '', 1) : 'Indisp.',
          n ? formatCalcValueText(n.protein_g, '', 1) : 'Indisp.',
          n ? formatCalcValueText(n.lipids_g, '', 1) : 'Indisp.',
        ];
      });

      const footRow = [
        [
          'Total da refeição',
          `${formatNumber(mealRes.totalGrams, 0)} g`,
          formatCalcValueText(mealRes.totals.energy_kcal, '', 1),
          formatCalcValueText(mealRes.totals.carbohydrates_g, '', 1),
          formatCalcValueText(mealRes.totals.protein_g, '', 1),
          formatCalcValueText(mealRes.totals.lipids_g, '', 1),
        ],
      ];

      if (typeof doc.autoTable === 'function') {
        doc.autoTable({
          startY: y,
          margin: { left: margin, right: margin, bottom: 24 },
          head: [['Alimento', 'Qtd.', 'kcal', 'Carb. (g)', 'Prot. (g)', 'Lip. (g)']],
          body: bodyRows,
          foot: footRow,
          theme: 'grid',
          styles: {
            font: 'helvetica',
            fontSize: 8.1,
            textColor: TEXT_MAIN,
            lineColor: BORDER,
            lineWidth: 0.2,
            cellPadding: 2.3,
          },
          headStyles: {
            fillColor: LIGHT_GREEN,
            textColor: BRAND_GREEN,
            fontStyle: 'bold',
            halign: 'left',
          },
          footStyles: {
            fillColor: SOFT_BG,
            textColor: TEXT_MAIN,
            fontStyle: 'bold',
          },
          columnStyles: {
            0: { cellWidth: 'auto', halign: 'left' },
            1: { cellWidth: 19, halign: 'right' },
            2: { cellWidth: 20, halign: 'right' },
            3: { cellWidth: 21, halign: 'right' },
            4: { cellWidth: 21, halign: 'right' },
            5: { cellWidth: 21, halign: 'right' },
          },
          didParseCell: (data) => {
            if (data.section === 'head' && data.column.index >= 1) {
              data.cell.styles.halign = 'right';
            }
            if (data.section === 'foot' && data.column.index >= 1) {
              data.cell.styles.halign = 'right';
            }
          },
        });
        y = doc.lastAutoTable.finalY + 8;
      } else {
        // Basic fallback if autoTable plugin did not load
        for (const row of [...bodyRows, ...footRow]) {
          if (y > pageHeight - 28) {
            doc.addPage();
            y = 18;
          }
          doc.setFontSize(7.8);
          doc.setTextColor(...TEXT_MAIN);
          doc.text(row.join(' | ').slice(0, 110), margin, y);
          y += 5;
        }
        y += 5;
      }
    }

    /* ---------------- Legend + Footer on Every Page ---------------- */
    const totalPages = doc.getNumberOfPages();
    for (let page = 1; page <= totalPages; page += 1) {
      doc.setPage(page);
      const fy = pageHeight - 17;

      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.3);
      doc.line(margin, fy, pageWidth - margin, fy);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(
        'Fonte: Tabela Brasileira de Composição de Alimentos (TACO), 4ª ed. rev. e ampl. — NEPA/UNICAMP (2011).',
        margin,
        fy + 4.3
      );
      doc.text(
        'Aviso: Os valores são estimativas calculadas a partir da composição dos alimentos e quantidades informadas. Não constitui avaliação clínica.',
        margin,
        fy + 8.1
      );
      doc.text(
        'Legenda: Tr = traço · NA = não aplicável · * = em reavaliação/parcial · Indisp. = não analisado.',
        margin,
        fy + 11.9
      );
      doc.text(`Gerado em ${generatedAt}  ·  Página ${page} de ${totalPages}`, pageWidth - margin, fy + 4.3, {
        align: 'right',
      });
    }

    const safeSlug = normalizeText(personName).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plano';
    const filename = `opentacotable-${safeSlug}.pdf`;
    doc.save(filename);
    return { ok: true, filename };
  } catch (err) {
    return {
      ok: false,
      error: `Erro ao gerar PDF: ${err?.message || 'falha inesperada'}.`,
    };
  }
}
