import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CashRegister,
  ClosingTotals,
  FIELD_LIMITS,
} from '../types/pos';
import { evaluateCashDifference } from '../utils/closingCalculations';
import {
  formatBRL,
  getBrasiliaDateTime,
  parseCurrencyInput,
} from '../utils/formatters';

interface CloseRegisterModalProps {
  isOpen: boolean;
  cashRegister: CashRegister;
  totals: ClosingTotals;
  onClose: () => void;
  onConfirmClose: (
    countedCashBalance: number,
    differenceNotes: string
  ) => Promise<void>;
}

export function CloseRegisterModal({
  isOpen,
  cashRegister,
  totals,
  onClose,
  onConfirmClose,
}: CloseRegisterModalProps) {
  const [countedInput, setCountedInput] = useState('');
  const [differenceNotes, setDifferenceNotes] = useState('');
  const [awaitingFinalConfirm, setAwaitingFinalConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [closingDate] = useState(() => getBrasiliaDateTime().dateStr);

  useEffect(() => {
    if (!isOpen) return;
    setCountedInput(
      totals.expectedCashBalance.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
    setDifferenceNotes('');
    setAwaitingFinalConfirm(false);
    setSubmitting(false);
    setErrorMsg(null);
  }, [isOpen, totals.expectedCashBalance]);

  if (!isOpen) return null;

  const parsedCounted = parseCurrencyInput(countedInput);
  const isValidCounted =
    Number.isFinite(parsedCounted) &&
    parsedCounted >= 0 &&
    parsedCounted <= FIELD_LIMITS.INITIAL_BALANCE_MAX * 10;

  const evaluation = isValidCounted
    ? evaluateCashDifference(parsedCounted, totals.expectedCashBalance)
    : null;

  function handleProceedToFinalStep() {
    if (!isValidCounted) {
      setErrorMsg('Informe um valor válido para o dinheiro realmente contado no caixa.');
      return;
    }
    setErrorMsg(null);
    setAwaitingFinalConfirm(true);
  }

  async function handleExecuteFinalClose() {
    if (!isValidCounted) {
      setErrorMsg('Informe um valor válido para o dinheiro realmente contado no caixa.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onConfirmClose(parsedCounted, differenceNotes);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Erro ao fechar o caixa no banco de dados.'
      );
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="close-register-modal-title"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl bg-white border border-[#E1E5EA] rounded-lg shadow-lg overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-[#E1E5EA] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-[#EFF6FC] text-[#0078D4] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="close-register-modal-title"
                className="text-base font-semibold text-[#333333]"
              >
                Confirmação de Fechamento do Caixa
              </h2>
              <p className="text-xs text-[#707070]">
                Ref.: {cashRegister.referenceDateBrasilia || closingDate}
                {cashRegister.deliveryPersonName ? ` · Entregador: ${cashRegister.deliveryPersonName}` : ''}
                {` · Fechamento por: ${cashRegister.responsibleName}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fechar janela de fechamento"
            className="p-2 rounded-md text-[#707070] hover:text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          {/* Resumo Completo */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div className="p-3 rounded-md border border-[#E1E5EA] bg-[#FAFBFC]">
              <p className="text-xs text-[#707070]">Valor inicial do caixa</p>
              <p className="font-mono-tabular font-semibold text-[#333333] mt-0.5">
                {formatBRL(totals.initialBalance)}
              </p>
            </div>
            <div className="p-3 rounded-md border border-[#E1E5EA] bg-[#FAFBFC]">
              <p className="text-xs text-[#707070]">Total de vendas (financeiro)</p>
              <p className="font-mono-tabular font-semibold text-[#333333] mt-0.5">
                {formatBRL(totals.totalSalesRevenue)}
              </p>
            </div>
            <div className="p-3 rounded-md border border-[#E1E5EA] bg-[#FAFBFC]">
              <p className="text-xs text-[#707070]">Total de entradas</p>
              <p className="font-mono-tabular font-semibold text-[#333333] mt-0.5">
                + {formatBRL(totals.totalEntries)}
              </p>
            </div>
            <div className="p-3 rounded-md border border-[#E1E5EA] bg-[#FAFBFC]">
              <p className="text-xs text-[#707070]">Total de saídas</p>
              <p className="font-mono-tabular font-semibold text-[#333333] mt-0.5">
                - {formatBRL(totals.totalWithdrawals)}
              </p>
            </div>
            <div className="p-3 rounded-md border border-[#0078D4]/30 bg-[#EFF6FC] col-span-2 sm:col-span-2">
              <p className="text-xs text-[#0078D4] font-medium">
                Dinheiro esperado no caixa
              </p>
              <p className="font-mono-tabular text-lg font-bold text-[#0078D4] mt-0.5">
                {formatBRL(totals.expectedCashBalance)}
              </p>
            </div>
          </div>

          {/* Totais por forma de pagamento + Vales + Bonificações */}
          <div className="border border-[#E1E5EA] rounded-md p-4 space-y-3">
            <h3 className="text-xs font-semibold text-[#333333] uppercase tracking-wide">
              Totais por Forma de Pagamento e Controles
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#707070]">Dinheiro:</span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {formatBRL(totals.cashSalesTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#707070]">Pix:</span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {formatBRL(totals.pixSalesTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#707070]">Débito:</span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {formatBRL(totals.debitSalesTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#707070]">Crédito:</span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {formatBRL(totals.creditSalesTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#707070]">Cheque:</span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {formatBRL(totals.checkSalesTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#707070]">Faturado:</span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {formatBRL(totals.billedSalesTotal)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E1E5EA] grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#707070]">Vales recebidos:</span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {totals.voucherItemsCount}{' '}
                  {totals.voucherItemsCount === 1 ? 'vale' : 'vales'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#707070]">
                  Bonificações ({totals.bonusSalesCount}{' '}
                  {totals.bonusSalesCount === 1 ? 'venda' : 'vendas'}):
                </span>
                <span className="font-mono-tabular font-semibold text-[#333333] whitespace-nowrap">
                  {formatBRL(totals.bonusSalesTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Dinheiro Realmente Contado */}
          <div className="border border-[#E1E5EA] rounded-md p-4 space-y-4 bg-[#FAFBFC]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label
                  htmlFor="counted-cash-input"
                  className="block text-sm font-semibold text-[#333333] mb-1.5"
                >
                  DINHEIRO REALMENTE CONTADO
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-[#707070]">
                    R$
                  </span>
                  <input
                    id="counted-cash-input"
                    type="text"
                    inputMode="decimal"
                    disabled={awaitingFinalConfirm || submitting}
                    value={countedInput}
                    onChange={(e) => {
                      setCountedInput(e.target.value);
                      setErrorMsg(null);
                    }}
                    className="w-full pl-11 pr-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white font-mono-tabular text-base font-semibold text-[#333333] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 disabled:bg-[#F5F6F8]"
                  />
                </div>
              </div>

              {/* Comparação Automática */}
              {evaluation && (
                <div className="p-3.5 rounded-md border border-[#E1E5EA] bg-white space-y-1">
                  <p className="text-xs text-[#707070]">Resultado da conferência</p>
                  <div className="flex items-center gap-2">
                    {evaluation.differenceStatus === 'CAIXA CONFERIDO' && (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                        <span className="text-sm font-bold text-[#16A34A]">
                          CAIXA CONFERIDO
                        </span>
                      </>
                    )}
                    {evaluation.differenceStatus === 'SOBRA DE CAIXA' && (
                      <>
                        <TrendingUp className="w-5 h-5 text-[#0078D4] shrink-0" />
                        <span className="text-sm font-bold text-[#0078D4]">
                          SOBRA DE CAIXA ({formatBRL(evaluation.differenceAmount)})
                        </span>
                      </>
                    )}
                    {evaluation.differenceStatus === 'FALTA DE CAIXA' && (
                      <>
                        <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0" />
                        <span className="text-sm font-bold text-[#DC2626]">
                          FALTA DE CAIXA ({formatBRL(Math.abs(evaluation.differenceAmount))})
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="difference-notes"
                className="block text-xs font-medium text-[#333333] mb-1"
              >
                Observação sobre a diferença (opcional)
              </label>
              <textarea
                id="difference-notes"
                rows={2}
                disabled={awaitingFinalConfirm || submitting}
                maxLength={FIELD_LIMITS.DIFFERENCE_NOTES_MAX}
                value={differenceNotes}
                onChange={(e) => setDifferenceNotes(e.target.value)}
                placeholder="Descreva o motivo caso haja sobra ou falta de caixa..."
                className="w-full px-3.5 py-2 rounded-md border border-[#E1E5EA] bg-white text-sm text-[#333333] focus:outline-none focus:border-[#0078D4] disabled:bg-[#F5F6F8] resize-none"
              />
            </div>
          </div>

          {/* Final Confirmation Prompt */}
          {awaitingFinalConfirm && (
            <div
              role="alert"
              className="p-4 rounded-md border border-[#D97706]/40 bg-[#FFFBEB] space-y-1.5"
            >
              <p className="text-sm font-semibold text-[#92400E]">
                Confirmação final obrigatória
              </p>
              <p className="text-xs text-[#92400E] leading-relaxed">
                Ao confirmar, este caixa será encerrado permanentemente com todas as vendas, movimentações e relatórios congelados. Não será possível realizar novas vendas ou movimentações neste caixa e o sistema abrirá a tela para iniciar um novo expediente.
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E1E5EA] bg-[#FAFBFC] flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          {!awaitingFinalConfirm ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] text-sm font-medium text-[#333333] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleProceedToFinalStep}
                disabled={!isValidCounted || submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Avançar para Confirmação Final
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setAwaitingFinalConfirm(false)}
                disabled={submitting}
                className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] text-sm font-medium text-[#333333] cursor-pointer"
              >
                Revisar valores
              </button>
              <button
                type="button"
                onClick={handleExecuteFinalClose}
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {submitting ? 'ENCERRANDO CAIXA...' : 'CONFIRMAR FECHAMENTO DO CAIXA'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
