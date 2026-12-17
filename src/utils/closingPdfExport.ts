import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CashClosingDetail } from '../types/pos';
import { formatBRL, getBrasiliaDateTime } from './formatters';
import { savePdfDocument } from './pdfDownload';

function getFinalY(doc: jsPDF, fallbackY: number): number {
  const withTable = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallbackY;
}

export async function exportClosingToPdf(
  detail: CashClosingDetail,
  voucherItemsCount: number
): Promise<void> {
  const { closing, movements, productSummaries } = detail;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;

  // Header band
  doc.setFillColor(0, 120, 212);
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Fechamento das Entregas — Relatório', marginX, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Ref.: ${closing.referenceDateBrasilia || closing.closingDateBrasilia}   |   Entregador: ${closing.deliveryPersonName || '-'}   |   Fechado por: ${closing.responsibleName}`,
    marginX,
    18
  );

  // Register Metadata
  let currentY = 32;
  doc.setTextColor(51, 51, 51);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Fechamento realizado em: ${closing.closingDateBrasilia} às ${closing.closingTimeBrasilia}`, marginX, currentY);
  doc.text(
    `Situação da conferência: ${closing.differenceStatus}`,
    pageWidth - marginX,
    currentY,
    { align: 'right' }
  );
  currentY += 5;

  if (closing.differenceNotes) {
    doc.setTextColor(112, 112, 112);
    const wrappedNotes = doc.splitTextToSize(
      `Observação da diferença: ${closing.differenceNotes}`,
      pageWidth - marginX * 2
    );
    doc.text(wrappedNotes, marginX, currentY);
    currentY += wrappedNotes.length * 4.5 + 2;
  } else {
    currentY += 3;
  }

  // 1. Resumo Financeiro e Conferência do Caixa
  doc.setTextColor(0, 120, 212);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Resumo Financeiro e Conferência do Caixa', marginX, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: { fillColor: [245, 246, 248], textColor: [51, 51, 51], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.5, textColor: [51, 51, 51] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Indicador / Composição do Caixa', 'Valor']],
    body: [
      ['Valor inicial do caixa', formatBRL(closing.initialBalance)],
      ['(+) Vendas em Dinheiro', formatBRL(closing.cashSalesTotal)],
      ['(+) Entradas manuais', formatBRL(closing.totalEntries)],
      ['(-) Saídas manuais', formatBRL(closing.totalWithdrawals)],
      ['(=) Saldo esperado em dinheiro', formatBRL(closing.expectedCashBalance)],
      ['Dinheiro realmente contado', formatBRL(closing.countedCashBalance)],
      [
        `Diferença (${closing.differenceStatus})`,
        formatBRL(closing.differenceAmount),
      ],
      ['Total vendido no dia (financeiro)', formatBRL(closing.totalSalesRevenue)],
      ['Total geral de movimentações', formatBRL(closing.totalFinancialMovements)],
    ],
  });

  currentY = getFinalY(doc, currentY) + 8;

  // 2. Movimento por Forma de Pagamento e Controles
  doc.setTextColor(0, 120, 212);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Movimento por Forma de Pagamento e Controles', marginX, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: { fillColor: [245, 246, 248], textColor: [51, 51, 51], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.5, textColor: [51, 51, 51] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Modalidade / Controle', 'Total']],
    body: [
      ['Dinheiro', formatBRL(closing.cashSalesTotal)],
      ['Pix', formatBRL(closing.pixSalesTotal)],
      ['Débito', formatBRL(closing.debitSalesTotal)],
      ['Crédito', formatBRL(closing.creditSalesTotal)],
      ['Cheque', formatBRL(closing.checkSalesTotal)],
      ['Faturado', formatBRL(closing.billedSalesTotal)],
      [
        'Quantidade de entrada de vales',
        `${voucherItemsCount} ${voucherItemsCount === 1 ? 'vale' : 'vales'}`,
      ],
      [
        `Bonificações (${closing.bonusSalesCount} ${closing.bonusSalesCount === 1 ? 'venda' : 'vendas'})`,
        formatBRL(closing.bonusSalesTotal),
      ],
    ],
  });

  currentY = getFinalY(doc, currentY) + 8;

  // 3. Movimentações Manuais do Caixa
  if (movements.length > 0) {
    if (currentY > 245) {
      doc.addPage();
      currentY = 18;
    }
    doc.setTextColor(0, 120, 212);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. Movimentações Manuais do Caixa', marginX, currentY);
    currentY += 3;

    autoTable(doc, {
      startY: currentY,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      headStyles: { fillColor: [245, 246, 248], textColor: [51, 51, 51], fontStyle: 'bold' },
      styles: { fontSize: 8.5, cellPadding: 2.3, textColor: [51, 51, 51] },
      columnStyles: {
        3: { halign: 'right', fontStyle: 'bold' },
      },
      head: [['Horário', 'Tipo', 'Motivo / Descrição', 'Valor']],
      body: movements.map((mov) => [
        mov.timeBrasilia,
        mov.type === 'entry' ? 'Entrada' : 'Saída',
        mov.reason,
        `${mov.type === 'entry' ? '+' : '-'} ${formatBRL(mov.amount)}`,
      ]),
    });

    currentY = getFinalY(doc, currentY) + 8;
  }

  // 4. Resumo de Produtos Vendidos
  if (productSummaries.length > 0) {
    if (currentY > 245) {
      doc.addPage();
      currentY = 18;
    }
    doc.setTextColor(0, 120, 212);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('4. Resumo de Produtos Vendidos', marginX, currentY);
    currentY += 3;

    autoTable(doc, {
      startY: currentY,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      headStyles: { fillColor: [245, 246, 248], textColor: [51, 51, 51], fontStyle: 'bold' },
      styles: { fontSize: 8.5, cellPadding: 2.3, textColor: [51, 51, 51] },
      columnStyles: {
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right', fontStyle: 'bold' },
      },
      head: [['Produto', 'Marca', 'Qtd.', 'Valor unit. ref.', 'Total']],
      body: productSummaries.map((prod) => [
        prod.productName,
        prod.brandName,
        String(prod.totalQuantity),
        formatBRL(prod.referenceUnitPrice),
        formatBRL(prod.totalAmount),
      ]),
    });

    currentY = getFinalY(doc, currentY) + 8;
  }

  // Page footer on every page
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

  const safeDate = closing.closingDateBrasilia.replace(/\//g, '-');
  const safeTime = closing.closingTimeBrasilia.replace(/:/g, '-');
  await savePdfDocument(doc, `Fechamento_Caixa_${safeDate}_${safeTime}.pdf`);
}
