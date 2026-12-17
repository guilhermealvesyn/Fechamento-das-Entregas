import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  CashMovement,
  CashMovementAudit,
  CashMovementType,
  CashRegister,
  ClosingTotals,
  ProductSalesSummary,
  Sale,
  SaleItem,
} from '../types/pos';
import {
  buildProductSalesSummary,
  calculateClosingTotals,
} from '../utils/closingCalculations';
import { formatBRL } from '../utils/formatters';
import { CashMovementsSection } from './CashMovementsSection';
import { CloseRegisterModal } from './CloseRegisterModal';
import { ClosingReportsSection } from './ClosingReportsSection';

interface FechamentoWorkspaceProps {
  cashRegister: CashRegister;
  sales: Sale[];
  saleItemsBySaleId: Record<string, SaleItem[]>;
  loadingSaleItems: boolean;
  movements: CashMovement[];
  audits: CashMovementAudit[];
  onCreateMovement: (input: {
    type: CashMovementType;
    amount: number;
    reason: string;
  }) => Promise<void>;
  onDeleteMovement: (movement: CashMovement, auditReason: string) => Promise<void>;
  onCloseRegister: (
    totals: ClosingTotals,
    productSummaries: ProductSalesSummary[],
    countedCashBalance: number,
    differenceNotes: string
  ) => Promise<void>;
}

export function FechamentoWorkspace({
  cashRegister,
  sales,
  saleItemsBySaleId,
  loadingSaleItems,
  movements,
  audits,
  onCreateMovement,
  onDeleteMovement,
  onCloseRegister,
}: FechamentoWorkspaceProps) {
  const [closeModalOpen, setCloseModalOpen] = useState(false);

  const totals = useMemo(
    () => calculateClosingTotals(cashRegister, sales, movements),
    [cashRegister, sales, movements]
  );

  const productSummaries = useMemo(
    () => buildProductSalesSummary(sales, saleItemsBySaleId),
    [sales, saleItemsBySaleId]
  );

  const paymentCards = [
    { label: 'Dinheiro', value: totals.cashSalesTotal },
    { label: 'Pix', value: totals.pixSalesTotal },
    { label: 'Débito', value: totals.debitSalesTotal },
    { label: 'Crédito', value: totals.creditSalesTotal },
    { label: 'Cheque', value: totals.checkSalesTotal },
    { label: 'Faturado', value: totals.billedSalesTotal },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Cabeçalho contextual do caixa aberto */}
      <div className="bg-white border border-[#E1E5EA] rounded-lg px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#333333]">
            Fechamento e Conferência do Caixa
          </h1>
          <p className="text-xs text-[#707070] mt-0.5">
            Fechamento por: <strong className="text-[#333333]">{cashRegister.responsibleName}</strong>
            {cashRegister.deliveryPersonName && (
              <>
                {' · '}Entregador: <strong className="text-[#333333]">{cashRegister.deliveryPersonName}</strong>
              </>
            )}
            {' · '}Data ref.: <span className="font-mono-tabular">{cashRegister.referenceDateBrasilia || cashRegister.openedAtFormatted}</span>
          </p>
        </div>

        <div className="text-xs text-[#707070] font-mono-tabular">
          {totals.totalSalesCount} {totals.totalSalesCount === 1 ? 'venda registrada' : 'vendas registradas'}
        </div>
      </div>

      {/* 1. RESUMO FINANCEIRO DO DIA */}
      <section aria-labelledby="financial-summary-heading" className="space-y-3">
        <h2
          id="financial-summary-heading"
          className="text-xs font-semibold text-[#707070] uppercase tracking-wider"
        >
          1. Resumo Financeiro do Dia
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">Total vendido no dia</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {formatBRL(totals.totalSalesRevenue)}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">Total de entradas manuais</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              + {formatBRL(totals.totalEntries)}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">Total de saídas manuais</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              - {formatBRL(totals.totalWithdrawals)}
            </p>
          </div>

          <div className="bg-[#EFF6FC] border border-[#0078D4]/30 rounded-lg p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#0078D4]">
              Saldo esperado em dinheiro
            </p>
            <p className="text-xl font-bold text-[#0078D4] font-mono-tabular mt-1.5">
              {formatBRL(totals.expectedCashBalance)}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">
              Total geral de movimentações
            </p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {formatBRL(totals.totalFinancialMovements)}
            </p>
          </div>
        </div>
      </section>

      {/* 2. MOVIMENTAÇÕES DO CAIXA */}
      <CashMovementsSection
        movements={movements}
        audits={audits}
        isRegisterOpen={cashRegister.status === 'open'}
        onCreateMovement={onCreateMovement}
        onDeleteMovement={onDeleteMovement}
      />

      {/* 3. MOVIMENTO POR FORMA DE PAGAMENTO */}
      <section aria-labelledby="payment-breakdown-heading" className="space-y-3">
        <h2
          id="payment-breakdown-heading"
          className="text-base font-semibold text-[#333333]"
        >
          MOVIMENTO POR FORMA DE PAGAMENTO
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {paymentCards.map((card) => (
            <div
              key={card.label}
              className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm space-y-1.5"
            >
              <p className="text-xs font-semibold text-[#707070]">
                {card.label}
              </p>
              <p className="text-lg font-bold text-[#333333] font-mono-tabular">
                {formatBRL(card.value)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. CONTROLE DE VALES UTILIZADOS (e Bonificações para transparência) */}
      <section
        aria-labelledby="vouchers-control-heading"
        className="grid grid-cols-1 lg:grid-cols-2 gap-4"
      >
        <div className="bg-white border border-[#E1E5EA] rounded-lg p-5 shadow-sm space-y-3">
          <h2
            id="vouchers-control-heading"
            className="text-sm font-semibold text-[#333333]"
          >
            CONTROLE DE VALES UTILIZADOS
          </h2>

          <div className="pt-2 border-t border-[#E1E5EA]">
            <p className="text-xs text-[#707070]">Quantidade de entrada de vales</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-0.5">
              {totals.voucherItemsCount}{' '}
              <span className="text-xs font-normal text-[#707070]">
                {totals.voucherItemsCount === 1 ? 'vale' : 'vales'}
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E1E5EA] rounded-lg p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-[#333333]">
            CONTROLE DE BONIFICAÇÕES
          </h3>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#E1E5EA]">
            <div>
              <p className="text-xs text-[#707070]">Vendas em bonificação</p>
              <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-0.5">
                {totals.bonusSalesCount}{' '}
                <span className="text-xs font-normal text-[#707070]">
                  {totals.bonusSalesCount === 1 ? 'venda' : 'vendas'}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#707070]">Valor de referência</p>
              <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-0.5">
                {formatBRL(totals.bonusSalesTotal)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. RESUMO DE PRODUTOS VENDIDOS */}
      <ClosingReportsSection
        productSummaries={productSummaries}
        loadingItems={loadingSaleItems}
      />

      {/* 7. CONFERÊNCIA DO CAIXA */}
      <section
        aria-labelledby="cash-audit-heading"
        className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E1E5EA]">
          <h2
            id="cash-audit-heading"
            className="text-base font-semibold text-[#333333]"
          >
            CONFERÊNCIA DO CAIXA
          </h2>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Demonstrativo do Dinheiro Físico */}
          <div className="lg:col-span-6 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#707070] uppercase tracking-wider mb-3">
              Composição do Dinheiro em Caixa
            </h3>
            <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-md">
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-[#333333]">VALOR INICIAL</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.initialBalance)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">(+) VENDAS EM DINHEIRO</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.cashSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">(+) ENTRADAS</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.totalEntries)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">(-) SAÍDAS</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.totalWithdrawals)}
                </span>
              </div>
              <div className="px-4 py-3 bg-[#EFF6FC] flex items-center justify-between">
                <span className="text-sm font-bold text-[#0078D4]">
                  (=) DINHEIRO ESPERADO
                </span>
                <span className="text-lg font-bold font-mono-tabular text-[#0078D4]">
                  {formatBRL(totals.expectedCashBalance)}
                </span>
              </div>
            </div>
          </div>

          {/* Demais Modalidades Financeiras (Separadas do Dinheiro Físico) */}
          <div className="lg:col-span-6 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#707070] uppercase tracking-wider mb-3">
              Outras Modalidades Financeiras do Dia
            </h3>
            <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-md">
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Pix</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.pixSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Débito</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.debitSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Crédito</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.creditSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Cheque</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.checkSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Faturado</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(totals.billedSalesTotal)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. BOTÃO DE FECHAMENTO DO CAIXA DO DIA */}
      <div className="bg-white border border-[#E1E5EA] rounded-lg p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-[#333333]">
          Encerramento do Expediente
        </h3>

        <button
          type="button"
          disabled={cashRegister.status !== 'open'}
          onClick={() => setCloseModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-50 text-white text-sm font-semibold tracking-wide transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          FECHAR CAIXA DO DIA
        </button>
      </div>

      <CloseRegisterModal
        isOpen={closeModalOpen}
        cashRegister={cashRegister}
        totals={totals}
        onClose={() => setCloseModalOpen(false)}
        onConfirmClose={async (countedCashBalance, differenceNotes) => {
          await onCloseRegister(
            totals,
            productSummaries,
            countedCashBalance,
            differenceNotes
          );
          setCloseModalOpen(false);
        }}
      />
    </div>
  );
}
