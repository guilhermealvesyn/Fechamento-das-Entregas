import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileDown,
  History,
  TrendingUp,
} from 'lucide-react';
import { CashClosing, CashClosingDetail } from '../types/pos';
import { buildProductSalesSummary } from '../utils/closingCalculations';
import { exportClosingToPdf } from '../utils/closingPdfExport';
import { formatBRL } from '../utils/formatters';
import { ClosingReportsSection } from './ClosingReportsSection';

interface HistoricoDetailViewProps {
  closing: CashClosing;
  detail: CashClosingDetail | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
}

export function HistoricoDetailView({
  closing,
  detail,
  loading,
  error,
  onRetry,
  onBack,
}: HistoricoDetailViewProps) {
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const sales = detail?.sales ?? [];
  const saleItemsBySaleId = detail?.saleItemsBySaleId ?? {};
  const movements = detail?.movements ?? [];
  const audits = detail?.audits ?? [];

  const productSummaries = useMemo(() => {
    if (detail?.productSummaries && detail.productSummaries.length > 0) {
      return detail.productSummaries;
    }
    return buildProductSalesSummary(sales, saleItemsBySaleId);
  }, [detail?.productSummaries, sales, saleItemsBySaleId]);

  const voucherItemsCount = useMemo(() => {
    if (!detail) {
      return closing.voucherSalesCount;
    }
    return detail.sales
      .filter((s) => s.paymentMethodName === 'Vale')
      .reduce((acc, s) => acc + s.totalItems, 0);
  }, [detail, closing.voucherSalesCount]);

  const paymentCards = [
    { label: 'Dinheiro', value: closing.cashSalesTotal },
    { label: 'Pix', value: closing.pixSalesTotal },
    { label: 'Débito', value: closing.debitSalesTotal },
    { label: 'Crédito', value: closing.creditSalesTotal },
    { label: 'Cheque', value: closing.checkSalesTotal },
    { label: 'Faturado', value: closing.billedSalesTotal },
  ];

  async function handleExportPdf() {
    setPdfError(null);
    setExportingPdf(true);
    try {
      const resolvedDetail: CashClosingDetail = detail ?? {
        closing,
        sales: [],
        saleItemsBySaleId: {},
        movements: [],
        audits: [],
        productSummaries,
      };
      await exportClosingToPdf(resolvedDetail, voucherItemsCount);
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : 'Não foi possível exportar o PDF.'
      );
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Barra superior: Voltar + Exportar PDF */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] text-xs font-semibold text-[#333333] transition-colors self-start cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao Histórico
        </button>

        <button
          type="button"
          disabled={loading || exportingPdf}
          onClick={handleExportPdf}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-60 text-white text-xs font-semibold tracking-wide transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          {exportingPdf ? 'GERANDO PDF...' : 'EXPORTAR PDF'}
        </button>
      </div>

      {pdfError && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 text-xs text-[#B91C1C]"
        >
          {pdfError}
        </div>
      )}

      {/* Cabeçalho do caixa fechado */}
      <div className="bg-white border border-[#E1E5EA] rounded-lg px-5 py-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold text-[#333333]">
              Fechamento de {closing.closingDateBrasilia}
            </h1>
            <span className="text-xs font-mono-tabular text-[#707070]">
              · {closing.closingTimeBrasilia}
            </span>
          </div>
          <p className="text-xs text-[#707070]">
            Entregador: <strong className="text-[#333333]">{closing.deliveryPersonName || 'Não informado'}</strong>
            {' · '}Fechado por: <strong className="text-[#333333]">{closing.responsibleName}</strong>
            {' · '}Data ref.: <span className="font-mono-tabular">{closing.referenceDateBrasilia || closing.closingDateBrasilia}</span>
          </p>
          {closing.differenceNotes && (
            <p className="text-xs text-[#707070]">
              Observação: <span className="text-[#333333]">{closing.differenceNotes}</span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
          {closing.differenceStatus === 'CAIXA CONFERIDO' && (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              <span className="text-[#16A34A]">CAIXA CONFERIDO</span>
            </>
          )}
          {closing.differenceStatus === 'SOBRA DE CAIXA' && (
            <>
              <TrendingUp className="w-4 h-4 text-[#0078D4]" />
              <span className="text-[#0078D4] font-mono-tabular">
                SOBRA DE CAIXA ({formatBRL(closing.differenceAmount)})
              </span>
            </>
          )}
          {closing.differenceStatus === 'FALTA DE CAIXA' && (
            <>
              <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
              <span className="text-[#DC2626] font-mono-tabular">
                FALTA DE CAIXA ({formatBRL(Math.abs(closing.differenceAmount))})
              </span>
            </>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#B91C1C]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="px-3 py-1.5 rounded-md bg-white border border-[#FECACA] font-semibold hover:bg-[#FEE2E2] cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* 1. RESUMO FINANCEIRO DO DIA */}
      <section aria-labelledby="hist-financial-summary-heading" className="space-y-3">
        <h2
          id="hist-financial-summary-heading"
          className="text-xs font-semibold text-[#707070] uppercase tracking-wider"
        >
          1. Resumo Financeiro do Dia
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">Total vendido no dia</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {formatBRL(closing.totalSalesRevenue)}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">Total de entradas manuais</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              + {formatBRL(closing.totalEntries)}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">Total de saídas manuais</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              - {formatBRL(closing.totalWithdrawals)}
            </p>
          </div>

          <div className="bg-[#EFF6FC] border border-[#0078D4]/30 rounded-lg p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#0078D4]">
              Saldo esperado em dinheiro
            </p>
            <p className="text-xl font-bold text-[#0078D4] font-mono-tabular mt-1.5">
              {formatBRL(closing.expectedCashBalance)}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">
              Total geral de movimentações
            </p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {formatBRL(closing.totalFinancialMovements)}
            </p>
          </div>
        </div>
      </section>

      {/* 2. MOVIMENTAÇÕES DO CAIXA (Somente leitura) */}
      <section
        aria-labelledby="hist-cash-movements-heading"
        className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E1E5EA] flex items-center justify-between gap-3">
          <h2
            id="hist-cash-movements-heading"
            className="text-base font-semibold text-[#333333]"
          >
            MOVIMENTAÇÕES DO CAIXA
          </h2>
          <button
            type="button"
            onClick={() => setShowAuditLog((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
              showAuditLog
                ? 'border-[#0078D4] bg-[#EFF6FC] text-[#0078D4]'
                : 'border-[#E1E5EA] bg-white text-[#707070] hover:text-[#333333]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Auditoria ({audits.length})
          </button>
        </div>

        {loading && !detail ? (
          <div className="px-6 py-8 text-center text-xs text-[#707070]">
            Carregando movimentações do caixa...
          </div>
        ) : movements.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#707070]">
            Nenhuma entrada ou saída manual registrada neste caixa.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E1E5EA] bg-[#FAFBFC] text-xs font-semibold text-[#707070]">
                  <th className="py-2.5 px-4">Horário</th>
                  <th className="py-2.5 px-4">Tipo</th>
                  <th className="py-2.5 px-4">Motivo / Descrição</th>
                  <th className="py-2.5 px-4 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E5EA] text-sm">
                {movements.map((mov) => {
                  const isEntry = mov.type === 'entry';
                  return (
                    <tr key={mov.id} className="hover:bg-[#FAFBFC] transition-colors">
                      <td className="py-2.5 px-4 font-mono-tabular text-xs text-[#707070] whitespace-nowrap">
                        {mov.timeBrasilia}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap text-xs font-medium text-[#333333]">
                        {isEntry ? 'Entrada' : 'Saída'}
                      </td>
                      <td className="py-2.5 px-4 text-[#333333]">{mov.reason}</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold whitespace-nowrap text-[#333333]">
                        {isEntry ? '+' : '-'} {formatBRL(mov.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {showAuditLog && (
          <div className="border-t border-[#E1E5EA] bg-[#FAFBFC] p-4 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#333333] uppercase tracking-wide">
              Registro de Auditoria das Movimentações
            </h3>
            {audits.length === 0 ? (
              <p className="text-xs text-[#707070] py-2">
                Nenhum evento de auditoria registrado neste caixa.
              </p>
            ) : (
              <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-md bg-white max-h-56 overflow-y-auto">
                {audits.map((aud) => (
                  <div
                    key={aud.id}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-medium text-[#333333]">
                        {aud.action === 'create'
                          ? 'Inclusão'
                          : aud.action === 'delete'
                            ? 'Exclusão'
                            : 'Fechamento'}
                        {' · '}
                        {aud.movementType === 'entry'
                          ? 'Entrada'
                          : aud.movementType === 'withdrawal'
                            ? 'Saída'
                            : 'Encerramento'}
                        {' · '}
                        <span className="text-[#707070] font-normal">{aud.reason}</span>
                      </p>
                      <p className="font-mono-tabular text-[#707070]">
                        {aud.performedAtBrasilia}
                      </p>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#333333] shrink-0">
                      {formatBRL(aud.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. MOVIMENTO POR FORMA DE PAGAMENTO */}
      <section aria-labelledby="hist-payment-breakdown-heading" className="space-y-3">
        <h2
          id="hist-payment-breakdown-heading"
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

      {/* 4. CONTROLE DE VALES E BONIFICAÇÕES */}
      <section
        aria-labelledby="hist-vouchers-control-heading"
        className="grid grid-cols-1 lg:grid-cols-2 gap-4"
      >
        <div className="bg-white border border-[#E1E5EA] rounded-lg p-5 shadow-sm space-y-3">
          <h2
            id="hist-vouchers-control-heading"
            className="text-sm font-semibold text-[#333333]"
          >
            CONTROLE DE VALES UTILIZADOS
          </h2>

          <div className="pt-2 border-t border-[#E1E5EA]">
            <p className="text-xs text-[#707070]">Quantidade de entrada de vales</p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-0.5">
              {voucherItemsCount}{' '}
              <span className="text-xs font-normal text-[#707070]">
                {voucherItemsCount === 1 ? 'vale' : 'vales'}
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
                {closing.bonusSalesCount}{' '}
                <span className="text-xs font-normal text-[#707070]">
                  {closing.bonusSalesCount === 1 ? 'venda' : 'vendas'}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#707070]">Valor de referência</p>
              <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-0.5">
                {formatBRL(closing.bonusSalesTotal)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. RESUMO DE PRODUTOS VENDIDOS */}
      <ClosingReportsSection
        productSummaries={productSummaries}
        loadingItems={loading}
      />

      {/* 7. CONFERÊNCIA DO CAIXA */}
      <section
        aria-labelledby="hist-cash-audit-heading"
        className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E1E5EA]">
          <h2
            id="hist-cash-audit-heading"
            className="text-base font-semibold text-[#333333]"
          >
            CONFERÊNCIA DO CAIXA
          </h2>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#707070] uppercase tracking-wider mb-3">
              Composição e Contagem do Dinheiro
            </h3>
            <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-md">
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-[#333333]">VALOR INICIAL</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.initialBalance)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">(+) VENDAS EM DINHEIRO</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.cashSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">(+) ENTRADAS</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.totalEntries)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">(-) SAÍDAS</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.totalWithdrawals)}
                </span>
              </div>
              <div className="px-4 py-2.5 bg-[#EFF6FC] flex items-center justify-between">
                <span className="text-sm font-bold text-[#0078D4]">
                  (=) DINHEIRO ESPERADO
                </span>
                <span className="text-base font-bold font-mono-tabular text-[#0078D4]">
                  {formatBRL(closing.expectedCashBalance)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-[#333333]">
                  DINHEIRO REALMENTE CONTADO
                </span>
                <span className="font-mono-tabular font-bold text-[#333333]">
                  {formatBRL(closing.countedCashBalance)}
                </span>
              </div>
              <div className="px-4 py-2.5 bg-[#FAFBFC] flex items-center justify-between text-sm">
                <span className="font-semibold text-[#333333]">
                  DIFERENÇA ({closing.differenceStatus})
                </span>
                <span
                  className={`font-mono-tabular font-bold ${
                    closing.differenceStatus === 'CAIXA CONFERIDO'
                      ? 'text-[#16A34A]'
                      : closing.differenceStatus === 'SOBRA DE CAIXA'
                        ? 'text-[#0078D4]'
                        : 'text-[#DC2626]'
                  }`}
                >
                  {formatBRL(closing.differenceAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#707070] uppercase tracking-wider mb-3">
              Outras Modalidades Financeiras do Dia
            </h3>
            <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-md">
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Pix</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.pixSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Débito</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.debitSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Crédito</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.creditSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Cheque</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.checkSalesTotal)}
                </span>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#333333]">Faturado</span>
                <span className="font-mono-tabular font-semibold text-[#333333]">
                  {formatBRL(closing.billedSalesTotal)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
