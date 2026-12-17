import { useMemo } from 'react';
import { ProductSalesSummary } from '../types/pos';
import { formatBRL } from '../utils/formatters';

interface ClosingReportsSectionProps {
  productSummaries: ProductSalesSummary[];
  loadingItems: boolean;
}

export function ClosingReportsSection({
  productSummaries,
  loadingItems,
}: ClosingReportsSectionProps) {
  const totalProductsQty = useMemo(
    () => productSummaries.reduce((acc, p) => acc + p.totalQuantity, 0),
    [productSummaries]
  );
  const totalProductsAmount = useMemo(
    () => productSummaries.reduce((acc, p) => acc + p.totalAmount, 0),
    [productSummaries]
  );

  return (
    <div className="space-y-6">
      {/* RESUMO DE PRODUTOS VENDIDOS */}
      <section
        aria-labelledby="products-summary-heading"
        className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E1E5EA]">
          <h2
            id="products-summary-heading"
            className="text-base font-semibold text-[#333333]"
          >
            RESUMO DE PRODUTOS VENDIDOS
          </h2>
        </div>

        {loadingItems && productSummaries.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#707070]">
            Consolidando quantidades de produtos vendidos...
          </div>
        ) : productSummaries.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#707070]">
            Nenhum produto vendido neste caixa até o momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E1E5EA] bg-[#FAFBFC] text-xs font-semibold text-[#707070]">
                  <th className="py-3 px-4">Produto</th>
                  <th className="py-3 px-4">Marca</th>
                  <th className="py-3 px-4 text-right">Qtd. total vendida</th>
                  <th className="py-3 px-4 text-right">Valor unit. de referência</th>
                  <th className="py-3 px-4 text-right">Total vendido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E5EA] text-sm">
                {productSummaries.map((prod) => (
                  <tr key={prod.productId} className="hover:bg-[#FAFBFC] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#333333]">
                      {prod.productName}
                    </td>
                    <td className="py-3 px-4 text-[#707070]">
                      {prod.brandName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#333333]">
                      {prod.totalQuantity}{' '}
                      {prod.totalQuantity === 1 ? 'unidade' : 'unidades'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#707070]">
                      {formatBRL(prod.referenceUnitPrice)}
                      {prod.hasVariablePrice ? ' (médio)' : ''}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#333333]">
                      {formatBRL(prod.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#E1E5EA] bg-[#FAFBFC] text-sm font-semibold text-[#333333]">
                  <td colSpan={2} className="py-3 px-4">
                    Total consolidado de saída de mercadorias
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular">
                    {totalProductsQty}{' '}
                    {totalProductsQty === 1 ? 'unidade' : 'unidades'}
                  </td>
                  <td className="py-3 px-4" />
                  <td className="py-3 px-4 text-right font-mono-tabular text-[#0078D4]">
                    {formatBRL(totalProductsAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
