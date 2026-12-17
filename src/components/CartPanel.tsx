import { Minus, Plus, Trash2, ArrowRight } from 'lucide-react';
import { CartItem } from '../types/pos';
import { formatBRL } from '../utils/formatters';

interface CartPanelProps {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onSetQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOpenCheckout: () => void;
}

export function CartPanel({
  items,
  totalItems,
  totalAmount,
  onUpdateQuantity,
  onSetQuantity,
  onRemoveItem,
  onClearCart,
  onOpenCheckout,
}: CartPanelProps) {
  const isEmpty = items.length === 0;

  return (
    <aside
      aria-label="Carrinho de compras"
      className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm flex flex-col h-full lg:max-h-[calc(100vh-148px)] lg:sticky lg:top-[84px]"
    >
      <div className="px-4 py-3.5 border-b border-[#E1E5EA] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[#333333] truncate">
            Carrinho da Venda
          </h2>
          <p className="text-xs text-[#707070] tabular-nums">
            {totalItems === 0
              ? 'Nenhum item selecionado'
              : `${totalItems} ${totalItems === 1 ? 'item adicionado' : 'itens adicionados'}`}
          </p>
        </div>

        {!isEmpty && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs font-medium text-[#707070] hover:text-[#DC2626] px-2 py-1 rounded hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Limpar
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#E1E5EA] min-h-[220px]">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
            <p className="text-sm font-medium text-[#333333]">
              Carrinho vazio
            </p>
            <p className="text-xs text-[#707070] mt-1 max-w-[230px] leading-relaxed">
              Selecione os produtos no catálogo ao lado para iniciar o atendimento.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.productId} className="p-3.5 hover:bg-[#FAFBFC] transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#333333] leading-snug break-words">
                    {item.productName}
                  </p>
                  <p className="text-xs text-[#707070] mt-0.5 font-mono-tabular">
                    {formatBRL(item.unitPrice)} un.
                    {item.brandName ? ` · ${item.brandName}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.productId)}
                  aria-label={`Remover ${item.productName}`}
                  title="Remover produto"
                  className="p-1.5 rounded-md text-[#707070] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-3">
                <div className="inline-flex items-center border border-[#E1E5EA] rounded-md bg-white">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.productId, -1)}
                    disabled={item.quantity <= 1}
                    aria-label={`Diminuir quantidade de ${item.productName}`}
                    className="w-8 h-8 flex items-center justify-center text-[#333333] hover:bg-[#F5F6F8] disabled:opacity-35 disabled:hover:bg-white rounded-l-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    step={1}
                    aria-label={`Quantidade de ${item.productName}`}
                    value={item.quantity}
                    onChange={(e) => {
                      const parsed = parseInt(e.target.value, 10);
                      if (!Number.isNaN(parsed) && parsed >= 1) {
                        onSetQuantity(item.productId, parsed);
                      }
                    }}
                    className="w-12 h-8 text-center text-sm font-semibold text-[#333333] font-mono-tabular bg-transparent focus:outline-none focus:bg-[#EFF6FC]/50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.productId, 1)}
                    aria-label={`Aumentar quantidade de ${item.productName}`}
                    className="w-8 h-8 flex items-center justify-center text-[#333333] hover:bg-[#F5F6F8] rounded-r-md transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right">
                  <span className="text-[11px] text-[#707070] block">Subtotal</span>
                  <span className="text-sm font-semibold text-[#333333] font-mono-tabular">
                    {formatBRL(item.subtotal)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-[#E1E5EA] bg-[#FAFBFC] rounded-b-lg space-y-3.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#707070]">
            <span>Quantidade total de itens</span>
            <span className="font-mono-tabular font-medium text-[#333333]">
              {totalItems}
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-1.5 border-t border-[#E1E5EA]">
            <span className="text-sm font-semibold text-[#333333]">
              Total da Venda
            </span>
            <span className="text-2xl font-bold text-[#0078D4] font-mono-tabular">
              {formatBRL(totalAmount)}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={isEmpty}
          onClick={onOpenCheckout}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:bg-[#CBD5E1] disabled:text-[#64748B] text-white text-sm font-semibold tracking-wide transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
        >
          FINALIZAR VENDA
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
