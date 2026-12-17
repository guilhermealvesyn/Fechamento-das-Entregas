import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, FileDown, RefreshCw, Search, Truck, X } from 'lucide-react';
import {
  fetchDeliveryPeopleOptions,
  fetchMonthlyExportReport,
} from '../services/posService';
import { MonthlyExportReport } from '../types/pos';
import { formatBRL, getBrasiliaDateTime } from '../utils/formatters';
import { exportMonthlyToPdf } from '../utils/monthlyPdfExport';

interface ExportarDadosWorkspaceProps {
  uid: string;
}

function getCurrentBrasiliaMonth(): string {
  const { dateStr } = getBrasiliaDateTime();
  const [, mm = '01', yyyy = '2026'] = dateStr.split('/');
  return `${yyyy}-${mm}`;
}

export function ExportarDadosWorkspace({ uid }: ExportarDadosWorkspaceProps) {
  const currentMonth = useMemo(() => getCurrentBrasiliaMonth(), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState<string>('ALL');
  const [deliveryPeopleOptions, setDeliveryPeopleOptions] = useState<string[]>([]);
  const [report, setReport] = useState<MonthlyExportReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [productQuery, setProductQuery] = useState<string>('');

  const loadMonthlyReport = useCallback(
    async (monthIso: string, deliveryPerson: string) => {
      if (!monthIso) return;
      setLoading(true);
      setError(null);
      try {
        const [data, people] = await Promise.all([
          fetchMonthlyExportReport(
            uid,
            monthIso,
            deliveryPerson === 'ALL' ? undefined : deliveryPerson
          ),
          fetchDeliveryPeopleOptions(uid),
        ]);
        setReport(data);
        setDeliveryPeopleOptions(people);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Erro ao carregar os dados consolidados do mês.'
        );
      } finally {
        setLoading(false);
      }
    },
    [uid]
  );

  useEffect(() => {
    loadMonthlyReport(selectedMonth, selectedDeliveryPerson);
  }, [loadMonthlyReport, selectedMonth, selectedDeliveryPerson]);

  const filteredProducts = useMemo(() => {
    if (!report) return [];
    const term = productQuery.trim().toLowerCase();
    if (!term) return report.productSummaries;
    return report.productSummaries.filter(
      (item) =>
        item.productName.toLowerCase().includes(term) ||
        item.brandName.toLowerCase().includes(term)
    );
  }, [report, productQuery]);

  const filteredUnitsTotal = useMemo(
    () => filteredProducts.reduce((acc, item) => acc + item.totalQuantity, 0),
    [filteredProducts]
  );

  const paymentBreakdown = useMemo(() => {
    if (!report) return [];
    return [
      { label: 'Dinheiro', value: report.cashSalesTotal },
      { label: 'Pix', value: report.pixSalesTotal },
      { label: 'Débito', value: report.debitSalesTotal },
      { label: 'Crédito', value: report.creditSalesTotal },
      { label: 'Cheque', value: report.checkSalesTotal },
      { label: 'Faturado', value: report.billedSalesTotal },
    ];
  }, [report]);

  async function handleExportPdf() {
    if (!report) return;
    setError(null);
    setExportingPdf(true);
    try {
      await exportMonthlyToPdf(report);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar ou compartilhar o PDF.'
      );
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Cabeçalho, Filtro Mensal e Botão Exportar PDF */}
      <div className="bg-white border border-[#E1E5EA] rounded-lg p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#333333]">
              Exportar Dados do Mês
            </h1>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            <button
              type="button"
              onClick={() => loadMonthlyReport(selectedMonth, selectedDeliveryPerson)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] disabled:opacity-50 text-xs font-medium text-[#333333] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>

            <button
              type="button"
              disabled={loading || exportingPdf || !report}
              onClick={handleExportPdf}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-60 text-white text-xs font-semibold tracking-wide transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              {exportingPdf ? 'GERANDO PDF...' : 'EXPORTAR PDF'}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E1E5EA] grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
          <div className="space-y-1">
            <label
              htmlFor="export-month-filter"
              className="block text-xs font-medium text-[#333333]"
            >
              Mês de referência
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Calendar className="w-4 h-4 text-[#707070] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="export-month-filter"
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedMonth(e.target.value);
                    }
                  }}
                  className="w-full pl-9 pr-3 py-2 rounded-md border border-[#E1E5EA] bg-white text-sm font-mono-tabular text-[#333333] focus:outline-none focus:border-[#0078D4]"
                />
              </div>

              {selectedMonth !== currentMonth && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(currentMonth)}
                  className="px-3 py-2 rounded-md border border-[#0078D4]/40 bg-[#EFF6FC] text-xs font-medium text-[#0078D4] whitespace-nowrap cursor-pointer"
                >
                  Atual
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="export-delivery-filter"
              className="block text-xs font-medium text-[#333333]"
            >
              Filtrar por entregador
            </label>
            <div className="relative">
              <Truck className="w-4 h-4 text-[#707070] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="export-delivery-filter"
                value={selectedDeliveryPerson}
                onChange={(e) => setSelectedDeliveryPerson(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-md border border-[#E1E5EA] bg-white text-sm text-[#333333] focus:outline-none focus:border-[#0078D4]"
              >
                <option value="ALL">Todos os entregadores</option>
                {deliveryPeopleOptions.map((person) => (
                  <option key={person} value={person}>
                    {person}
                  </option>
                ))}
              </select>
            </div>
          </div>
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
            onClick={() => loadMonthlyReport(selectedMonth, selectedDeliveryPerson)}
            className="px-3 py-1.5 rounded-md bg-white border border-[#FECACA] font-semibold hover:bg-[#FEE2E2] cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* 1. INDICADORES DO MÊS (Destaque principal para quantidade de produtos) */}
      <section aria-labelledby="export-kpi-heading" className="space-y-3">
        <h2
          id="export-kpi-heading"
          className="text-xs font-semibold text-[#707070] uppercase tracking-wider"
        >
          Resumo do Mês
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="bg-[#EFF6FC] border border-[#0078D4]/30 rounded-lg p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#0078D4]">
              Total de produtos vendidos
            </p>
            <p className="text-2xl font-bold text-[#0078D4] font-mono-tabular mt-1.5">
              {loading ? '...' : report?.totalProductsQuantity ?? 0}{' '}
              <span className="text-xs font-normal">
                {(report?.totalProductsQuantity ?? 0) === 1 ? 'unidade' : 'unidades'}
              </span>
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">
              Total vendido no mês
            </p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {loading ? '...' : formatBRL(report?.totalSalesRevenue ?? 0)}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">
              Entradas manuais no mês
            </p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {loading ? '...' : `+ ${formatBRL(report?.totalEntries ?? 0)}`}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">
              Saídas manuais no mês
            </p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {loading ? '...' : `- ${formatBRL(report?.totalWithdrawals ?? 0)}`}
            </p>
          </div>

          <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm">
            <p className="text-xs font-medium text-[#707070]">
              Vales recebidos no mês
            </p>
            <p className="text-xl font-bold text-[#333333] font-mono-tabular mt-1.5">
              {loading ? '...' : report?.voucherItemsCount ?? 0}{' '}
              <span className="text-xs font-normal text-[#707070]">
                {(report?.voucherItemsCount ?? 0) === 1 ? 'vale' : 'vales'}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* 2. PRODUTOS VENDIDOS NO MÊS EM QUANTIDADE (Seção Principal) */}
      <section
        aria-labelledby="export-products-heading"
        className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E1E5EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              id="export-products-heading"
              className="text-base font-semibold text-[#333333]"
            >
              PRODUTOS VENDIDOS NO MÊS
            </h2>
            <p className="text-xs text-[#707070] mt-0.5">
              Quantidade total consolidada por produto (inclui todas as formas de pagamento)
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#707070] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder="Buscar produto ou marca..."
              aria-label="Buscar produto ou marca no relatório mensal"
              className="w-full pl-9 pr-8 py-2 rounded-md border border-[#E1E5EA] bg-white text-xs text-[#333333] focus:outline-none focus:border-[#0078D4]"
            />
            {productQuery && (
              <button
                type="button"
                onClick={() => setProductQuery('')}
                aria-label="Limpar busca de produto"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#707070] hover:text-[#333333] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-[#E1E5EA]">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="px-5 py-3.5 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="space-y-2">
                  <div className="h-4 w-52 bg-[#F5F6F8] rounded" />
                  <div className="h-3 w-28 bg-[#F5F6F8] rounded" />
                </div>
                <div className="h-5 w-20 bg-[#F5F6F8] rounded" />
              </div>
            ))}
          </div>
        ) : !report || report.productSummaries.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-[#333333]">
              Nenhum produto vendido neste mês.
            </p>
            <p className="text-xs text-[#707070]">
              Selecione outro mês de referência ou registre vendas na aba Venda.
            </p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#707070]">
            Nenhum produto encontrado para &ldquo;{productQuery}&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E1E5EA] bg-[#FAFBFC] text-xs font-semibold text-[#707070]">
                  <th className="py-2.5 px-4 w-12 text-center">#</th>
                  <th className="py-2.5 px-4">Produto</th>
                  <th className="py-2.5 px-4">Marca</th>
                  <th className="py-2.5 px-4 text-right">Quantidade vendida</th>
                  <th className="py-2.5 px-5 text-right">Total de referência</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E5EA] text-sm">
                {filteredProducts.map((item, idx) => (
                  <tr
                    key={item.productId}
                    className="hover:bg-[#FAFBFC] transition-colors"
                  >
                    <td className="py-3 px-4 text-center font-mono-tabular text-xs text-[#707070]">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#333333]">
                      {item.productName}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#707070]">
                      {item.brandName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-[#0078D4] whitespace-nowrap">
                      {item.totalQuantity}{' '}
                      <span className="text-xs font-normal text-[#707070]">un.</span>
                    </td>
                    <td className="py-3 px-5 text-right font-mono-tabular text-[#333333] whitespace-nowrap">
                      {formatBRL(item.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#E1E5EA] bg-[#EFF6FC] text-sm font-semibold">
                  <td className="py-3 px-4" />
                  <td colSpan={2} className="py-3 px-4 text-[#0078D4]">
                    {productQuery
                      ? `Total filtrado (${filteredProducts.length} ${
                          filteredProducts.length === 1 ? 'produto' : 'produtos'
                        })`
                      : `Total geral (${report.productSummaries.length} ${
                          report.productSummaries.length === 1 ? 'produto' : 'produtos'
                        })`}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-bold text-[#0078D4] whitespace-nowrap">
                    {filteredUnitsTotal} un.
                  </td>
                  <td className="py-3 px-5" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {/* 3. VALORES MOVIMENTADOS NO MÊS + CONTROLE DE VALES */}
      {report && (
        <section
          aria-labelledby="export-financial-heading"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <div className="lg:col-span-7 bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E1E5EA]">
              <h2
                id="export-financial-heading"
                className="text-base font-semibold text-[#333333]"
              >
                VALORES MOVIMENTADOS NO MÊS
              </h2>
            </div>

            <div className="p-5">
              <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-md">
                {paymentBreakdown.map((row) => (
                  <div
                    key={row.label}
                    className="px-4 py-2.5 flex items-center justify-between text-sm"
                  >
                    <span className="text-[#333333]">{row.label}</span>
                    <span className="font-mono-tabular font-semibold text-[#333333]">
                      {formatBRL(row.value)}
                    </span>
                  </div>
                ))}
                <div className="px-4 py-2.5 bg-[#FAFBFC] flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#333333]">
                    Total vendido no mês (Financeiro)
                  </span>
                  <span className="font-mono-tabular font-bold text-[#333333]">
                    {formatBRL(report.totalSalesRevenue)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#333333]">(+) Entradas manuais no mês</span>
                  <span className="font-mono-tabular font-semibold text-[#333333]">
                    {formatBRL(report.totalEntries)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#333333]">(-) Saídas manuais no mês</span>
                  <span className="font-mono-tabular font-semibold text-[#333333]">
                    {formatBRL(report.totalWithdrawals)}
                  </span>
                </div>
                <div className="px-4 py-3 bg-[#EFF6FC] flex items-center justify-between">
                  <span className="text-sm font-bold text-[#0078D4]">
                    (=) Total movimentado no mês
                  </span>
                  <span className="text-base font-bold font-mono-tabular text-[#0078D4]">
                    {formatBRL(report.totalFinancialMovements)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#E1E5EA] rounded-lg p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-semibold text-[#333333]">
                CONTROLE DE VALES NO MÊS
              </h3>
              <div className="pt-2 border-t border-[#E1E5EA]">
                <p className="text-xs text-[#707070]">
                  Quantidade de entrada de vales
                </p>
                <p className="text-2xl font-bold text-[#333333] font-mono-tabular mt-1">
                  {report.voucherItemsCount}{' '}
                  <span className="text-xs font-normal text-[#707070]">
                    {report.voucherItemsCount === 1 ? 'vale' : 'vales'}
                  </span>
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E1E5EA] rounded-lg p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-semibold text-[#333333]">
                BONIFICAÇÕES E MOVIMENTO OPERACIONAL
              </h3>
              <div className="divide-y divide-[#E1E5EA] border border-[#E1E5EA] rounded-md text-sm">
                <div className="px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[#333333]">
                    Bonificações ({report.bonusSalesCount}{' '}
                    {report.bonusSalesCount === 1 ? 'venda' : 'vendas'})
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#333333]">
                    {formatBRL(report.bonusSalesTotal)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[#333333]">Caixas fechados no mês</span>
                  <span className="font-mono-tabular font-semibold text-[#333333]">
                    {report.closingsCount}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[#333333]">Vendas registradas no mês</span>
                  <span className="font-mono-tabular font-semibold text-[#333333]">
                    {report.totalSalesCount}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
