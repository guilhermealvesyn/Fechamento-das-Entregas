import { useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Gift,
  Landmark,
  QrCode,
  ReceiptText,
  Ticket,
  X,
} from 'lucide-react';
import { CartItem, CashRegister, PaymentMethod, PaymentMethodName } from '../types/pos';
import { formatBRL, getBrasiliaDateTime } from '../utils/formatters';

interface CheckoutModalProps {
  isOpen: boolean;
  cartItems: CartItem[];
  totalItems: number;
  totalAmount: number;
  paymentMethods: PaymentMethod[];
  cashRegister: CashRegister;
  onClose: () => void;
  onConfirmSale: (paymentMethod: PaymentMethod) => Promise<void>;
}

function getPaymentIcon(name: PaymentMethodName) {
  switch (name) {
    case 'Dinheiro':
      return Banknote;
    case 'Pix':
      return QrCode;
    case 'Débito':
    case 'Crédito':
      return CreditCard;
    case 'Cheque':
      return FileCheck2;
    case 'Faturado':
      return Landmark;
    case 'Vale':
      return Ticket;
    case 'Bonificação':
      return Gift;
    default:
      return CreditCard;
  }
}

export function CheckoutModal({
  isOpen,
  cartItems,
  totalItems,
  totalAmount,
  paymentMethods,
  cashRegister,
  onClose,
  onConfirmSale,
}: CheckoutModalProps) {
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowBrasilia, setNowBrasilia] = useState(() => getBrasiliaDateTime());

  useEffect(() => {
    if (!isOpen) return;
    setSelectedMethodId('');
    setErrorMsg(null);
    setSubmitting(false);
    setNowBrasilia(getBrasiliaDateTime());

    const timer = window.setInterval(() => {
      setNowBrasilia(getBrasiliaDateTime());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeMethods = paymentMethods.filter((pm) => pm.active);
  const selectedMethod = activeMethods.find((pm) => pm.id === selectedMethodId) || null;

  async function handleConfirm() {
    if (cartItems.length === 0) {
      setErrorMsg('Não é possível finalizar uma venda sem produtos.');
      return;
    }
    if (!selectedMethod) {
      setErrorMsg('Selecione uma forma de pagamento antes de concluir a venda.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onConfirmSale(selectedMethod);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Erro ao registrar venda no banco de dados.'
      );
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl bg-white border border-[#E1E5EA] rounded-lg shadow-lg overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-[#E1E5EA] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-[#EFF6FC] text-[#0078D4] flex items-center justify-center shrink-0">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div>
              <h2 id="checkout-modal-title" className="text-base font-semibold text-[#333333]">
                Finalização da Venda
              </h2>
              <p className="text-xs text-[#707070]">
                {cashRegister.deliveryPersonName ? `Entregador: ${cashRegister.deliveryPersonName} · ` : ''}
                Conferente: {cashRegister.responsibleName} · {totalItems}{' '}
                {totalItems === 1 ? 'item' : 'itens'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fechar janela de finalização"
            className="p-2 rounded-md text-[#707070] hover:text-[#333333] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-[#333333]">
                1. Resumo dos Produtos
              </h3>
              <span className="text-xs text-[#707070] tabular-nums">
                {totalItems} {totalItems === 1 ? 'unidade' : 'unidades'}
              </span>
            </div>
            <div className="border border-[#E1E5EA] rounded-md overflow-hidden">
              <div className="max-h-44 overflow-y-auto divide-y divide-[#E1E5EA]">
                {cartItems.map((item) => (
                  <div
                    key={item.productId}
                    className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm bg-white"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#333333] truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-[#707070] font-mono-tabular">
                        {item.quantity} × {formatBRL(item.unitPrice)} · {item.brandName}
                      </p>
                    </div>
                    <span className="font-semibold text-[#333333] font-mono-tabular shrink-0">
                      {formatBRL(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="px-4 py-3 bg-[#F5F6F8] border-t border-[#E1E5EA] flex items-center justify-between">
                <span className="text-sm font-semibold text-[#333333]">
                  Valor Total da Venda
                </span>
                <span className="text-lg font-bold text-[#0078D4] font-mono-tabular">
                  {formatBRL(totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#333333] mb-2.5">
              2. Forma de Pagamento
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {activeMethods.map((method) => {
                const Icon = getPaymentIcon(method.name);
                const isSelected = selectedMethodId === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      setSelectedMethodId(method.id);
                      setErrorMsg(null);
                    }}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-md border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#0078D4] bg-[#EFF6FC] text-[#0078D4]'
                        : 'border-[#E1E5EA] bg-white text-[#333333] hover:border-[#B6C2CF] hover:bg-[#FAFBFC]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#0078D4]' : 'text-[#707070]'}`} />
                    <span className="text-sm font-medium whitespace-nowrap truncate">
                      {method.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedMethod && (
            <div className="border border-[#0078D4]/30 bg-[#F8FBFF] rounded-md p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0078D4]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Resumo Final da Venda</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                  <p className="text-xs text-[#707070]">Produtos vendidos</p>
                  <p className="font-medium text-[#333333] tabular-nums">
                    {cartItems.length} {cartItems.length === 1 ? 'produto' : 'produtos'} ({totalItems}{' '}
                    {totalItems === 1 ? 'item' : 'itens'})
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-[#707070]">Forma de pagamento escolhida</p>
                  <p className="font-semibold text-[#333333]">
                    {selectedMethod.name}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-[#707070]">Data e horário (Brasília)</p>
                  <p className="font-mono-tabular font-medium text-[#333333]">
                    {nowBrasilia.dateStr} · {nowBrasilia.timeStr}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-[#707070]">Valor total</p>
                  <p className="text-base font-bold text-[#0078D4] font-mono-tabular">
                    {formatBRL(totalAmount)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E1E5EA] bg-[#FAFBFC] flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] text-sm font-medium text-[#333333] transition-colors cursor-pointer"
          >
            Voltar ao carrinho
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedMethod || submitting || cartItems.length === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:bg-[#CBD5E1] disabled:text-[#64748B] text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'REGISTRANDO VENDA...' : 'CONFIRMAR VENDA'}
          </button>
        </div>
      </div>
    </div>
  );
}
