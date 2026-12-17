import {
  CashMovement,
  CashRegister,
  ClosingTotals,
  DifferenceStatus,
  NO_BRAND_LABEL,
  ProductSalesSummary,
  Sale,
  SaleItem,
} from '../types/pos';
import { roundCurrency } from './formatters';

export function calculateClosingTotals(
  cashRegister: CashRegister,
  sales: Sale[],
  movements: CashMovement[]
): ClosingTotals {
  let cashSalesTotal = 0;
  let pixSalesTotal = 0;
  let debitSalesTotal = 0;
  let creditSalesTotal = 0;
  let checkSalesTotal = 0;
  let billedSalesTotal = 0;
  let voucherSalesCount = 0;
  let voucherItemsCount = 0;
  const voucherSalesTotal = 0;
  let bonusSalesCount = 0;
  let bonusSalesTotal = 0;

  for (const sale of sales) {
    switch (sale.paymentMethodName) {
      case 'Dinheiro':
        cashSalesTotal = roundCurrency(cashSalesTotal + sale.totalAmount);
        break;
      case 'Pix':
        pixSalesTotal = roundCurrency(pixSalesTotal + sale.totalAmount);
        break;
      case 'Débito':
        debitSalesTotal = roundCurrency(debitSalesTotal + sale.totalAmount);
        break;
      case 'Crédito':
        creditSalesTotal = roundCurrency(creditSalesTotal + sale.totalAmount);
        break;
      case 'Cheque':
        checkSalesTotal = roundCurrency(checkSalesTotal + sale.totalAmount);
        break;
      case 'Faturado':
        billedSalesTotal = roundCurrency(billedSalesTotal + sale.totalAmount);
        break;
      case 'Vale':
        voucherSalesCount += 1;
        voucherItemsCount += sale.totalItems;
        break;
      case 'Bonificação':
        bonusSalesCount += 1;
        bonusSalesTotal = roundCurrency(bonusSalesTotal + sale.totalAmount);
        break;
    }
  }

  // Vale e Bonificação NÃO entram no faturamento financeiro nem no saldo do caixa
  const totalSalesRevenue = roundCurrency(
    cashSalesTotal +
      pixSalesTotal +
      debitSalesTotal +
      creditSalesTotal +
      checkSalesTotal +
      billedSalesTotal
  );

  let totalEntries = 0;
  let totalWithdrawals = 0;

  for (const mov of movements) {
    if (mov.type === 'entry') {
      totalEntries = roundCurrency(totalEntries + mov.amount);
    } else if (mov.type === 'withdrawal') {
      totalWithdrawals = roundCurrency(totalWithdrawals + mov.amount);
    }
  }

  const initialBalance = roundCurrency(cashRegister.initialBalance);

  // Saldo esperado em dinheiro = Valor Inicial + Vendas em Dinheiro + Entradas - Saídas
  const expectedCashBalance = roundCurrency(
    initialBalance + cashSalesTotal + totalEntries - totalWithdrawals
  );

  // Total geral de movimentações financeiras = Faturamento financeiro + Entradas - Saídas
  const totalFinancialMovements = roundCurrency(
    totalSalesRevenue + totalEntries - totalWithdrawals
  );

  return {
    initialBalance,
    cashSalesTotal,
    pixSalesTotal,
    debitSalesTotal,
    creditSalesTotal,
    checkSalesTotal,
    billedSalesTotal,
    voucherSalesCount,
    voucherItemsCount,
    voucherSalesTotal,
    bonusSalesCount,
    bonusSalesTotal,
    totalSalesCount: sales.length,
    totalSalesRevenue,
    totalEntries,
    totalWithdrawals,
    expectedCashBalance,
    totalFinancialMovements,
  };
}

export function buildProductSalesSummary(
  sales: Sale[],
  saleItemsBySaleId: Record<string, SaleItem[]>
): ProductSalesSummary[] {
  const grouped = new Map<
    string,
    {
      productId: string;
      productName: string;
      brandName: string;
      unitPrices: Set<number>;
      totalQuantity: number;
      totalAmount: number;
    }
  >();

  for (const sale of sales) {
    const items = saleItemsBySaleId[sale.id] || [];
    for (const item of items) {
      const existing = grouped.get(item.productId);
      if (existing) {
        existing.totalQuantity += item.quantity;
        existing.totalAmount = roundCurrency(existing.totalAmount + item.subtotal);
        existing.unitPrices.add(item.unitPrice);
      } else {
        grouped.set(item.productId, {
          productId: item.productId,
          productName: item.productName,
          brandName: item.brandName || NO_BRAND_LABEL,
          unitPrices: new Set([item.unitPrice]),
          totalQuantity: item.quantity,
          totalAmount: roundCurrency(item.subtotal),
        });
      }
    }
  }

  const list: ProductSalesSummary[] = [];
  for (const entry of grouped.values()) {
    const hasVariablePrice = entry.unitPrices.size > 1;
    const referenceUnitPrice =
      entry.totalQuantity > 0
        ? roundCurrency(entry.totalAmount / entry.totalQuantity)
        : Array.from(entry.unitPrices)[0] || 0;

    list.push({
      productId: entry.productId,
      productName: entry.productName,
      brandName: entry.brandName,
      referenceUnitPrice,
      hasVariablePrice,
      totalQuantity: entry.totalQuantity,
      totalAmount: entry.totalAmount,
    });
  }

  return list.sort((a, b) => {
    if (b.totalQuantity !== a.totalQuantity) {
      return b.totalQuantity - a.totalQuantity;
    }
    return a.productName.localeCompare(b.productName, 'pt-BR');
  });
}

export function evaluateCashDifference(
  countedCash: number,
  expectedCash: number
): {
  differenceAmount: number;
  differenceStatus: DifferenceStatus;
} {
  const diff = roundCurrency(countedCash - expectedCash);
  if (Math.abs(diff) < 0.005) {
    return {
      differenceAmount: 0,
      differenceStatus: 'CAIXA CONFERIDO',
    };
  }
  if (diff > 0) {
    return {
      differenceAmount: diff,
      differenceStatus: 'SOBRA DE CAIXA',
    };
  }
  return {
    differenceAmount: diff,
    differenceStatus: 'FALTA DE CAIXA',
  };
}
