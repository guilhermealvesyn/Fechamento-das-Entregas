import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MonthlyExportReport } from '../types/pos';
import { formatBRL, getBrasiliaDateTime } from './formatters';
import { savePdfDocument } from './pdfDownload';

function getFinalY(doc: jsPDF, fallbackY: number): number {
  const withTable = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallbackY;
}

export async function exportMonthlyToPdf(
  report: MonthlyExportReport
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;

  // Header band
  doc.setFillColor(0, 120, 212);
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Fechamento das Entregas — Relatório Mensal', marginX, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const deliverySubtitle = report.deliveryPersonName
    ? `Entregador: ${report.deliveryPersonName}`
    : 'Entregador: Todos os entregadores';
  doc.text(
    `Mês de referência: ${report.monthLabel}   |   ${deliverySubtitle}`,
    marginX,
    18
  );

  let currentY = 32;
  if (report.responsibleNames.length > 0) {
    doc.setTextColor(80, 80, 80);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      `Fechado por: ${report.responsibleNames.join(', ')}`,
      marginX,
      currentY
    );
    currentY += 7;
  }

  // 1. Total de Produtos Vendidos no Mês (Quantidade)
  doc.setTextColor(0, 120, 212);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Produtos Vendidos no Mês (Quantidade)', marginX, currentY);
  currentY += 3;

  if (report.productSummaries.length > 0) {
    autoTable(doc, {
      startY: currentY,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      headStyles: { fillColor: [245, 246, 248], textColor: [51, 51, 51], fontStyle: 'bold' },
      footStyles: { fillColor: [239, 246, 252], textColor: [0, 120, 212], fontStyle: 'bold' },
      styles: { fontSize: 8.5, cellPadding: 2.3, textColor: [51, 51, 51] },
      columnStyles: {
        0: { halign: 'center', cellWidth: 12 },
        3: { halign: 'right', fontStyle: 'bold' },
        4: { halign: 'right' },
      },
      head: [['#', 'Produto', 'Marca', 'Qtd. vendida', 'Total ref. (R$)']],
      body: report.productSummaries.map((prod, idx) => [
        String(idx + 1),
        prod.productName,
        prod.brandName,
        String(prod.totalQuantity),
        formatBRL(prod.totalAmount),
      ]),
      foot: [
        [
          '',
          'TOTAL DE UNIDADES VENDIDAS NO MÊS',
          '',
          String(report.totalProductsQuantity),
          '',
        ],
      ],
    });
    currentY = getFinalY(doc, currentY) + 8;
  } else {
    doc.setTextColor(112, 112, 112);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Nenhum produto vendido no mês selecionado.', marginX, currentY + 4);
    currentY += 12;
  }

  // 2. Valores Movimentados no Mês
  if (currentY > 225) {
    doc.addPage();
    currentY = 18;
  }
  doc.setTextColor(0, 120, 212);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Valores Movimentados no Mês', marginX, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: { fillColor: [245, 246, 248], textColor: [51, 51, 51], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.4, textColor: [51, 51, 51] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Discriminação Financeira', 'Valor']],
    body: [
      ['Dinheiro', formatBRL(report.cashSalesTotal)],
      ['Pix', formatBRL(report.pixSalesTotal)],
      ['Débito', formatBRL(report.debitSalesTotal)],
      ['Crédito', formatBRL(report.creditSalesTotal)],
      ['Cheque', formatBRL(report.checkSalesTotal)],
      ['Faturado', formatBRL(report.billedSalesTotal)],
      ['Total vendido no mês (Financeiro)', formatBRL(report.totalSalesRevenue)],
      ['(+) Entradas manuais no mês', formatBRL(report.totalEntries)],
      ['(-) Saídas manuais no mês', formatBRL(report.totalWithdrawals)],
      ['(=) Total geral movimentado no mês', formatBRL(report.totalFinancialMovements)],
    ],
  });

  currentY = getFinalY(doc, currentY) + 8;

  // 3. Controle de Vales e Bonificações
  if (currentY > 235) {
    doc.addPage();
    currentY = 18;
  }
  doc.setTextColor(0, 120, 212);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Vales e Resumo Operacional do Mês', marginX, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: { fillColor: [245, 246, 248], textColor: [51, 51, 51], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.4, textColor: [51, 51, 51] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Controle / Indicador', 'Resultado']],
    body: [
      [
        'Quantidade de entrada de vales no mês',
        `${report.voucherItemsCount} ${report.voucherItemsCount === 1 ? 'vale' : 'vales'}`,
      ],
      [
        `Bonificações no mês (${report.bonusSalesCount} ${report.bonusSalesCount === 1 ? 'venda' : 'vendas'})`,
        formatBRL(report.bonusSalesTotal),
      ],
      ['Caixas fechados no mês', String(report.closingsCount)],
      ['Total de vendas registradas no mês', String(report.totalSalesCount)],
    ],
  });

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  const generatedAt = getBrasiliaDateTime().fullStr;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(112, 112, 112);
    doc.text(
      `Fechamento das Entregas · Emitido em ${generatedAt}`,
      marginX,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(
      `Página ${i} de ${totalPages}`,
      pageWidth - marginX,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'right' }
    );
  }

  const safeDeliverySuffix = report.deliveryPersonName
    ? `_${report.deliveryPersonName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')}`
    : '';
  await savePdfDocument(
    doc,
    `Relatorio_Mensal_${report.monthIso}${safeDeliverySuffix}.pdf`
  );
}
