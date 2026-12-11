import { jsPDF } from 'jspdf';
import {
  DiyMatchResult,
  PantryItem,
  RecipeMatchResult,
} from '../types';
import { getExpirationInfo } from './pantryUtils';

const PAGE_W = 1240; // A4 @ ~150 DPI width
const PAGE_H = 1754; // A4 @ ~150 DPI height
const MARGIN = 84;
const CONTENT_W = PAGE_W - MARGIN * 2;

interface PdfLine {
  text: string;
  font: string;
  color: string;
  lineHeight: number;
  indent?: number;
}

class CanvasPdfBuilder {
  private pages: HTMLCanvasElement[] = [];
  private ctx!: CanvasRenderingContext2D;
  private y = MARGIN;
  private readonly title: string;
  private readonly subtitle: string;

  constructor(title: string, subtitle: string) {
    this.title = title;
    this.subtitle = subtitle;
    this.newPage(true);
  }

  private newPage(isFirst: boolean) {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    // Мягкий светлый фон листа для печати
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Верхняя акцентная полоса
    ctx.fillStyle = '#047857';
    ctx.fillRect(0, 0, PAGE_W, 16);

    this.pages.push(canvas);
    this.ctx = ctx;

    if (isFirst) {
      ctx.fillStyle = '#047857';
      ctx.font = '600 20px "IBM Plex Sans", sans-serif';
      ctx.fillText('WhatCanIDo', MARGIN, 74);

      ctx.fillStyle = '#64748B';
      ctx.font = '400 18px "IBM Plex Sans", sans-serif';
      const dateStr = new Date().toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const dateW = ctx.measureText(dateStr).width;
      ctx.fillText(dateStr, PAGE_W - MARGIN - dateW, 74);

      this.y = 124;
      this.addWrappedText(this.title, {
        font: '700 38px "Manrope", "IBM Plex Sans", sans-serif',
        color: '#0F172A',
        lineHeight: 48,
      });

      if (this.subtitle) {
        this.y += 6;
        this.addWrappedText(this.subtitle, {
          font: '400 21px "IBM Plex Sans", sans-serif',
          color: '#475569',
          lineHeight: 30,
        });
      }

      this.y += 18;
      this.addDivider();
      this.y += 18;
    } else {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 16px "IBM Plex Sans", sans-serif';
      ctx.fillText(`WhatCanIDo — ${this.title}`, MARGIN, 64);
      this.y = 104;
    }
  }

  private ensureSpace(neededHeight: number) {
    if (this.y + neededHeight > PAGE_H - MARGIN) {
      this.newPage(false);
    }
  }

  private wrapText(text: string, font: string, maxWidth: number): string[] {
    this.ctx.font = font;
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (this.ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines.length > 0 ? lines : [''];
  }

  addDivider() {
    this.ensureSpace(16);
    this.ctx.strokeStyle = '#E2E8F0';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(MARGIN, this.y);
    this.ctx.lineTo(PAGE_W - MARGIN, this.y);
    this.ctx.stroke();
    this.y += 14;
  }

  addSectionTitle(title: string) {
    this.y += 10;
    this.ensureSpace(46);
    this.ctx.fillStyle = '#047857';
    this.ctx.font = '700 24px "Manrope", "IBM Plex Sans", sans-serif';
    this.ctx.fillText(title, MARGIN, this.y + 24);
    this.y += 42;
  }

  addWrappedText(
    text: string,
    opts: {
      font: string;
      color: string;
      lineHeight: number;
      indent?: number;
      prefix?: string;
    }
  ) {
    const indent = opts.indent ?? 0;
    const maxW = CONTENT_W - indent;
    const lines = this.wrapText(text, opts.font, maxW);

    for (let i = 0; i < lines.length; i++) {
      this.ensureSpace(opts.lineHeight);
      this.ctx.font = opts.font;
      this.ctx.fillStyle = opts.color;
      if (i === 0 && opts.prefix) {
        this.ctx.fillText(opts.prefix, MARGIN, this.y + opts.lineHeight * 0.78);
      }
      this.ctx.fillText(
        lines[i],
        MARGIN + indent,
        this.y + opts.lineHeight * 0.78
      );
      this.y += opts.lineHeight;
    }
  }

  addRow(left: string, right: string, rightColor = '#475569') {
    const rowHeight = 36;
    this.ensureSpace(rowHeight + 6);

    this.ctx.font = '500 20px "IBM Plex Sans", sans-serif';
    this.ctx.fillStyle = '#0F172A';
    const maxLeft = CONTENT_W - 280;
    let displayLeft = left;
    while (
      this.ctx.measureText(displayLeft).width > maxLeft &&
      displayLeft.length > 3
    ) {
      displayLeft = displayLeft.slice(0, -4) + '…';
    }
    this.ctx.fillText(displayLeft, MARGIN, this.y + 25);

    this.ctx.font = '500 18px "IBM Plex Sans", sans-serif';
    this.ctx.fillStyle = rightColor;
    const rightW = this.ctx.measureText(right).width;
    this.ctx.fillText(right, PAGE_W - MARGIN - rightW, this.y + 25);

    this.ctx.strokeStyle = '#F1F5F9';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(MARGIN, this.y + rowHeight);
    this.ctx.lineTo(PAGE_W - MARGIN, this.y + rowHeight);
    this.ctx.stroke();

    this.y += rowHeight + 4;
  }

  addSpace(px: number) {
    this.y += px;
  }

  save(filename: string) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidthMm = doc.internal.pageSize.getWidth();
    const pageHeightMm = doc.internal.pageSize.getHeight();

    this.pages.forEach((canvas, idx) => {
      if (idx > 0) doc.addPage();
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      doc.addImage(imgData, 'JPEG', 0, 0, pageWidthMm, pageHeightMm);
    });

    doc.save(filename);
  }
}

function sanitizeFileSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function downloadPantryPdf(pantry: PantryItem[]) {
  const foodItems = pantry.filter((i) => i.category !== 'Материалы и DIY');
  const diyItems = pantry.filter((i) => i.category === 'Материалы и DIY');

  const pdf = new CanvasPdfBuilder(
    'Домашние запасы и сроки годности',
    `Всего позиций: ${pantry.length} (продуктов: ${foodItems.length}, материалов для самоделок: ${diyItems.length})`
  );

  if (foodItems.length > 0) {
    pdf.addSectionTitle(`Продукты (${foodItems.length})`);
    const sortedFood = [...foodItems].sort((a, b) =>
      (a.expirationDate || '9999').localeCompare(b.expirationDate || '9999')
    );
    for (const item of sortedFood) {
      const exp = getExpirationInfo(item.expirationDate);
      const color =
        exp.status === 'expired'
          ? '#B91C1C'
          : exp.status === 'urgent' || exp.status === 'soon'
          ? '#B45309'
          : '#047857';
      pdf.addRow(
        `${item.name} — ${item.quantity} ${item.unit}`,
        exp.label,
        color
      );
    }
  }

  if (diyItems.length > 0) {
    pdf.addSpace(12);
    pdf.addSectionTitle(`Материалы для самоделок (${diyItems.length})`);
    for (const item of diyItems) {
      pdf.addRow(
        item.name,
        `${item.quantity} ${item.unit}`,
        '#475569'
      );
    }
  }

  pdf.save('whatcanido-pantry.pdf');
}

export function downloadMissingListPdf(match: RecipeMatchResult) {
  const { recipe, missingIngredients, matchedIngredients } = match;
  const pdf = new CanvasPdfBuilder(
    `Список покупок: ${recipe.title}`,
    `${recipe.mealType} · ${recipe.prepMinutes} мин · Совпадение: ${match.matchPercentage}%`
  );

  pdf.addSectionTitle(`Нужно докупить (${missingIngredients.length})`);
  if (missingIngredients.length === 0) {
    pdf.addWrappedText('Все ингредиенты уже есть у вас дома.', {
      font: '500 20px "IBM Plex Sans", sans-serif',
      color: '#047857',
      lineHeight: 30,
    });
  } else {
    for (const ing of missingIngredients) {
      pdf.addRow(`☐  ${ing.name}`, ing.amount, '#B45309');
    }
  }

  if (matchedIngredients.length > 0) {
    pdf.addSpace(14);
    pdf.addSectionTitle(`Уже есть дома (${matchedIngredients.length})`);
    for (const { ingredient, pantryItem } of matchedIngredients) {
      pdf.addRow(
        `✓  ${ingredient.name}`,
        `В наличии: ${pantryItem.quantity} ${pantryItem.unit}`,
        '#047857'
      );
    }
  }

  pdf.save(`shopping-${sanitizeFileSlug(recipe.title) || 'list'}.pdf`);
}

export function downloadRecipePdf(match: RecipeMatchResult) {
  const { recipe, matchedIngredients, missingIngredients } = match;
  const pdf = new CanvasPdfBuilder(
    recipe.title,
    `${recipe.mealType} · ${recipe.prepMinutes} мин · ${recipe.servings} порц. · Совпадение: ${match.matchPercentage}%`
  );

  pdf.addWrappedText(recipe.description, {
    font: '400 20px "IBM Plex Sans", sans-serif',
    color: '#334155',
    lineHeight: 30,
  });

  pdf.addSpace(10);
  pdf.addSectionTitle(`Ингредиенты (${recipe.ingredients.length})`);
  for (const { ingredient } of matchedIngredients) {
    pdf.addRow(`✓  ${ingredient.name}`, `${ingredient.amount} · есть дома`, '#047857');
  }
  for (const ingredient of missingIngredients) {
    pdf.addRow(`☐  ${ingredient.name}`, `${ingredient.amount} · докупить`, '#B45309');
  }

  pdf.addSpace(12);
  pdf.addSectionTitle('Шаги приготовления');
  recipe.steps.forEach((step, idx) => {
    pdf.addWrappedText(step, {
      font: '400 20px "IBM Plex Sans", sans-serif',
      color: '#0F172A',
      lineHeight: 30,
      indent: 36,
      prefix: `${idx + 1}.`,
    });
    pdf.addSpace(8);
  });

  pdf.save(`recipe-${sanitizeFileSlug(recipe.title) || 'dish'}.pdf`);
}

export function downloadDiyPdf(match: DiyMatchResult) {
  const { project, matchedMaterials, missingMaterials } = match;
  const pdf = new CanvasPdfBuilder(
    project.title,
    `${project.category} · ${project.durationMinutes} мин · Сложность: ${project.difficulty}`
  );

  pdf.addWrappedText(project.description, {
    font: '400 20px "IBM Plex Sans", sans-serif',
    color: '#334155',
    lineHeight: 30,
  });

  pdf.addSpace(10);
  pdf.addSectionTitle(`Материалы (${project.materials.length})`);
  for (const { material } of matchedMaterials) {
    pdf.addRow(`✓  ${material.name}`, `${material.amount} · есть дома`, '#047857');
  }
  for (const material of missingMaterials) {
    pdf.addRow(`☐  ${material.name}`, `${material.amount} · нужно найти`, '#B45309');
  }

  pdf.addSpace(12);
  pdf.addSectionTitle('Пошаговая инструкция');
  project.steps.forEach((step, idx) => {
    pdf.addWrappedText(step, {
      font: '400 20px "IBM Plex Sans", sans-serif',
      color: '#0F172A',
      lineHeight: 30,
      indent: 36,
      prefix: `${idx + 1}.`,
    });
    pdf.addSpace(8);
  });

  if (project.tip) {
    pdf.addSpace(8);
    pdf.addWrappedText(`Совет: ${project.tip}`, {
      font: '500 19px "IBM Plex Sans", sans-serif',
      color: '#047857',
      lineHeight: 28,
    });
  }

  pdf.save(`diy-${sanitizeFileSlug(project.title) || 'craft'}.pdf`);
}
