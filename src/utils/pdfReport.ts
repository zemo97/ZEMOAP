import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  DashboardSummary,
  MonthlyBucket,
  PeriodFilter,
  ProductPeriodStat,
  StoreProfile,
} from '../types/zemoap';
import { formatFCFA, formatPeriodLabel, formatTodayLongFR, getTodayISO } from './calculations';

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return [5, 150, 105];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return [5, 150, 105];
  return [r, g, b];
}

function cleanPdfText(text: string): string {
  return text
    .replace(/[\u202f\u00a0]/g, ' ')
    .replace(/’/g, "'")
    .replace(/—/g, '-');
}

function pdfFCFA(value: number): string {
  return cleanPdfText(formatFCFA(value));
}

export function exportZemoapReportPDF(params: {
  profile: StoreProfile | null;
  periodFilter: PeriodFilter;
  summary: DashboardSummary;
  reportBuckets: MonthlyBucket[];
  productPeriodStats: ProductPeriodStat[];
}) {
  const { profile, periodFilter, summary, reportBuckets, productPeriodStats } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  const storeName = cleanPdfText(profile?.storeName || 'ZEMOAP');
  const ownerName = cleanPdfText(profile?.ownerName || 'Gérant');
  const periodLabel = cleanPdfText(formatPeriodLabel(periodFilter));
  const primaryRgb = hexToRgb(profile?.primaryColor || '#059669');
  const secondaryRgb = hexToRgb(profile?.secondaryColor || '#0f172a');

  // Bandeau d'en-tête
  doc.setFillColor(secondaryRgb[0], secondaryRgb[1], secondaryRgb[2]);
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setFillColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
  doc.rect(0, 30, pageWidth, 1.8, 'F');

  let titleStartX = margin;
  if (profile?.logoDataUrl && profile.logoDataUrl.startsWith('data:image/')) {
    try {
      const fmt = profile.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(profile.logoDataUrl, fmt, margin, 5, 20, 20);
      titleStartX = margin + 24;
    } catch {
      // Logo ignoré si format non supporté par jsPDF
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(storeName, titleStartX, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Rapport de suivi commercial, stock et tresorerie', titleStartX, 19.5);
  doc.setFontSize(8.5);
  doc.text(cleanPdfText(`Periode : ${periodLabel}`), titleStartX, 25);

  doc.setFontSize(8);
  doc.text(cleanPdfText(`Responsable : ${ownerName}`), pageWidth - margin, 13, {
    align: 'right',
  });
  doc.text(cleanPdfText(`Edite le ${formatTodayLongFR()}`), pageWidth - margin, 19.5, {
    align: 'right',
  });

  let cursorY = 39;

  // Section 1 : Synthèse KPI
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Synthese financiere & commerciale', margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: {
      fillColor: primaryRgb,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Indicateur (Flux Argent / Produits)', 'Valeur', 'Indicateur Stock / Activite', 'Valeur']],
    body: [
      [
        "Chiffre d'Affaires Net",
        pdfFCFA(summary.netRevenue),
        'Valeur Stock Disponible',
        pdfFCFA(summary.availableStockValue),
      ],
      [
        'Marge Brute Produits',
        pdfFCFA(summary.grossMargin),
        'Valeur Commandes en Cours',
        pdfFCFA(summary.inTransitValue),
      ],
      [
        'Budget Publicite Ads',
        pdfFCFA(summary.adSpend),
        'Unites Entrees / Vendues',
        `+${summary.entriesUnits} u / -${summary.unitsSold} u`,
      ],
      [
        'Benefice Net Reel',
        pdfFCFA(summary.realNetProfit),
        'Remises Accordees',
        pdfFCFA(summary.totalDiscounts),
      ],
      [
        "Total Entrees d'Argent",
        pdfFCFA(summary.totalMoneyIn),
        "Total Sorties d'Argent",
        pdfFCFA(summary.totalMoneyOut),
      ],
      [
        'Point Total en Caisse',
        pdfFCFA(summary.cashBalance),
        'Apports / Autres Entrees Cash',
        pdfFCFA(summary.manualCashIn),
      ],
    ],
  });

  cursorY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 95) + 8;

  // Section 2 : Ventilation des sorties d'argent & pertes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("2. Repartition des sorties d'argent & pertes stock", margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    margin: { left: margin, right: margin },
    theme: 'striped',
    headStyles: {
      fillColor: secondaryRgb,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Poste de sortie / perte', 'Montant (FCFA)']],
    body: [
      ['Achats marchandises & Frais Cargo / Douane', pdfFCFA(summary.subOutflows.merchandiseAndCargo)],
      ['Livraisons (caisse + livraisons offertes)', pdfFCFA(summary.subOutflows.deliveries)],
      ['Publicite Ads (Facebook, TikTok, etc.)', pdfFCFA(summary.subOutflows.ads)],
      ['Autres depenses operationnelles', pdfFCFA(summary.subOutflows.otherExpenses)],
      ['Pertes & echantillons produits (cout stock)', pdfFCFA(summary.subOutflows.productLossesValue)],
    ],
  });

  cursorY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 145) + 8;

  // Section 3 : Détail mensuel de la période
  if (cursorY > pageHeight - 55) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Detail mensuel sur la periode', margin, cursorY);

  const monthlyTotals = reportBuckets.reduce(
    (acc, b) => {
      acc.entries += b.entriesUnits;
      acc.sold += b.unitsSold;
      acc.moneyIn += b.totalMoneyIn;
      acc.merch += b.subOutflows.merchandiseAndCargo;
      acc.deliv += b.subOutflows.deliveries;
      acc.ads += b.subOutflows.ads;
      acc.other += b.subOutflows.otherExpenses;
      acc.moneyOut += b.totalMoneyOut;
      acc.profit += b.netProfit;
      acc.delta += b.cashNetDelta;
      return acc;
    },
    {
      entries: 0,
      sold: 0,
      moneyIn: 0,
      merch: 0,
      deliv: 0,
      ads: 0,
      other: 0,
      moneyOut: 0,
      profit: 0,
      delta: 0,
    }
  );

  autoTable(doc, {
    startY: cursorY + 3,
    margin: { left: margin, right: margin },
    theme: 'striped',
    headStyles: {
      fillColor: primaryRgb,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right', fontStyle: 'bold' },
      8: { halign: 'right', fontStyle: 'bold' },
    },
    head: [
      [
        'Mois',
        'Prod (+ / -)',
        'Entrees Arg.',
        'Achats/Cargo',
        'Livr.',
        'Pub Ads',
        'Autres',
        'Sorties Arg.',
        'Benefice Net',
      ],
    ],
    body: reportBuckets.map((b) => [
      cleanPdfText(b.label),
      `+${b.entriesUnits} / -${b.unitsSold}`,
      pdfFCFA(b.totalMoneyIn),
      pdfFCFA(b.subOutflows.merchandiseAndCargo),
      pdfFCFA(b.subOutflows.deliveries),
      pdfFCFA(b.subOutflows.ads),
      pdfFCFA(b.subOutflows.otherExpenses),
      pdfFCFA(b.totalMoneyOut),
      pdfFCFA(b.netProfit),
    ]),
    foot: [
      [
        'TOTAL',
        `+${monthlyTotals.entries} / -${monthlyTotals.sold}`,
        pdfFCFA(monthlyTotals.moneyIn),
        pdfFCFA(monthlyTotals.merch),
        pdfFCFA(monthlyTotals.deliv),
        pdfFCFA(monthlyTotals.ads),
        pdfFCFA(monthlyTotals.other),
        pdfFCFA(monthlyTotals.moneyOut),
        pdfFCFA(monthlyTotals.profit),
      ],
    ],
  });

  cursorY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 200) + 8;

  // Section 4 : Performance par produit sur la période
  if (productPeriodStats.length > 0) {
    if (cursorY > pageHeight - 50) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('4. Performance des produits sur la periode', margin, cursorY);

    autoTable(doc, {
      startY: cursorY + 3,
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: {
        fillColor: secondaryRgb,
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
      columnStyles: {
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right', fontStyle: 'bold' },
      },
      head: [
        ['Produit', 'Provenance', 'Dispo', 'Entrees (u)', 'Vendues (u)', 'CA Net', 'Marge Brute'],
      ],
      body: productPeriodStats.map((p) => [
        cleanPdfText(`${p.name} (${p.reference})`),
        cleanPdfText(p.origin),
        `${p.availableStock} u`,
        `+${p.entriesQty} u`,
        `${p.soldQty} u`,
        pdfFCFA(p.netRevenue),
        pdfFCFA(p.grossMargin),
      ]),
    });
  }

  // Pied de page avec pagination
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      cleanPdfText(`${storeName} - Rapport genere automatiquement`),
      margin,
      pageHeight - 8
    );
    doc.text(`Page ${i} / ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  const safeSlug = storeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`${safeSlug || 'zemoap'}-rapport-${getTodayISO()}.pdf`);
}
