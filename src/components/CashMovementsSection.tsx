import { FormEvent, useEffect, useState } from 'react';
import { History, Trash2, X } from 'lucide-react';
import {
  CashMovement,
  CashMovementAudit,
  CashMovementType,
  FIELD_LIMITS,
} from '../types/pos';
import {
  formatBRL,
  getBrasiliaDateTime,
  parseCurrencyInput,
} from '../utils/formatters';

interface CashMovementsSectionProps {
  movements: CashMovement[];
  audits: CashMovementAudit[];
  isRegisterOpen: boolean;
  onCreateMovement: (input: {
    type: CashMovementType;
    amount: number;
    reason: string;
  }) => Promise<void>;
  onDeleteMovement: (movement: CashMovement, auditReason: string) => Promise<void>;
}

const ENTRY_SUGGESTIONS = ['Reforço de caixa', 'Troco', 'Outros'];
const WITHDRAWAL_SUGGESTIONS = [
  'Retirada de dinheiro',
  'Pagamento de despesa',
  'Outros',
];

export function CashMovementsSection({
  movements,
  audits,
  isRegisterOpen,
  onCreateMovement,
  onDeleteMovement,
}: CashMovementsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [movementType, setMovementType] = useState<CashMovementType>('entry');
  const [amountInput, setAmountInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [nowBrasilia, setNowBrasilia] = useState(() => getBrasiliaDateTime());
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingMovement, setDeletingMovement] = useState<CashMovement | null>(null);
  const [auditNoteInput, setAuditNoteInput] = useState('');
  const [showAuditLog, setShowAuditLog] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    setNowBrasilia(getBrasiliaDateTime());
    const timer = window.setInterval(() => {
      setNowBrasilia(getBrasiliaDateTime());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [modalOpen]);

  function openMovementModal(type: CashMovementType) {
    setMovementType(type);
    setAmountInput('');
    setReasonInput('');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsedAmount = parseCurrencyInput(amountInput);
    if (
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > FIELD_LIMITS.MOVEMENT_AMOUNT_MAX
    ) {
      setFormError('Informe um valor válido maior que R$ 0,00.');
      return;
    }

    const cleanReason = reasonInput.trim();
    if (!cleanReason) {
      setFormError('Informe o motivo ou descrição da movimentação.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateMovement({
        type: movementType,
        amount: parsedAmount,
        reason: cleanReason,
      });
      setModalOpen(false);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Erro ao registrar movimentação.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingMovement) return;
    setSubmitting(true);
    try {
      await onDeleteMovement(deletingMovement, auditNoteInput);
      setDeletingMovement(null);
      setAuditNoteInput('');
    } finally {
      setSubmitting(false);
    }
  }

  const suggestions =
    movementType === 'entry' ? ENTRY_SUGGESTIONS : WITHDRAWAL_SUGGESTIONS;

  return (
    <section
      aria-labelledby="cash-movements-heading"
      className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-[#E1E5EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2
            id="cash-movements-heading"
            className="text-base font-semibold text-[#333333]"
          >
            MOVIMENTAÇÕES DO CAIXA
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!isRegisterOpen}
            onClick={() => openMovementModal('entry')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-50 text-white text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            + ADICIONAR ENTRADA
          </button>
          <button
            type="button"
            disabled={!isRegisterOpen}
            onClick={() => openMovementModal('withdrawal')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] disabled:opacity-50 text-[#333333] text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            - ADICIONAR SAÍDA
          </button>
          <button
            type="button"
            onClick={() => setShowAuditLog((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showAuditLog
                ? 'border-[#0078D4] bg-[#EFF6FC] text-[#0078D4]'
                : 'border-[#E1E5EA] bg-white text-[#707070] hover:text-[#333333]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Auditoria ({audits.length})
          </button>
        </div>
      </div>

      {/* Active Movements Table */}
      {movements.length === 0 ? (
        <div className="px-6 py-8 text-center text-xs text-[#707070]">
          Nenhuma entrada ou saída manual lançada neste caixa até o momento.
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
                <th className="py-2.5 px-4 text-right">Ações</th>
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
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={!isRegisterOpen}
                        onClick={() => {
                          setDeletingMovement(mov);
                          setAuditNoteInput('');
                        }}
                        title="Excluir movimentação com registro de auditoria"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E1E5EA] text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Excluir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Audit Log Panel */}
      {showAuditLog && (
        <div className="border-t border-[#E1E5EA] bg-[#FAFBFC] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#333333] uppercase tracking-wide">
              Registro de Auditoria das Movimentações
            </h3>
          </div>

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

      {/* Create Movement Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="movement-modal-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white border border-[#E1E5EA] rounded-lg shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E1E5EA] flex items-center justify-between">
              <h3
                id="movement-modal-title"
                className="text-base font-semibold text-[#333333]"
              >
                {movementType === 'entry'
                  ? 'Adicionar Entrada no Caixa'
                  : 'Adicionar Saída no Caixa'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-[#707070] hover:text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
                >
                  {formError}
                </div>
              )}

              {/* Tipo de movimentação */}
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1.5">
                  Tipo de movimentação
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMovementType('entry')}
                    className={`py-2.5 px-3 rounded-md border text-sm font-medium transition-colors cursor-pointer ${
                      movementType === 'entry'
                        ? 'border-[#0078D4] bg-[#EFF6FC] text-[#0078D4]'
                        : 'border-[#E1E5EA] bg-white text-[#707070] hover:text-[#333333]'
                    }`}
                  >
                    Entrada
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementType('withdrawal')}
                    className={`py-2.5 px-3 rounded-md border text-sm font-medium transition-colors cursor-pointer ${
                      movementType === 'withdrawal'
                        ? 'border-[#0078D4] bg-[#EFF6FC] text-[#0078D4]'
                        : 'border-[#E1E5EA] bg-white text-[#707070] hover:text-[#333333]'
                    }`}
                  >
                    Saída
                  </button>
                </div>
              </div>

              {/* Valor + Data e horário automáticos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="mov-amount"
                    className="block text-sm font-medium text-[#333333] mb-1"
                  >
                    Valor da movimentação
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#707070]">
                      R$
                    </span>
                    <input
                      id="mov-amount"
                      type="text"
                      inputMode="decimal"
                      required
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="0,00"
                      className="w-full pl-10 pr-3 py-2.5 rounded-md border border-[#E1E5EA] font-mono-tabular text-sm text-[#333333] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#333333] mb-1">
                    Data e horário (Brasília)
                  </label>
                  <div className="px-3.5 py-2.5 rounded-md border border-[#E1E5EA] bg-[#F5F6F8] font-mono-tabular text-sm text-[#333333]">
                    {nowBrasilia.dateStr} · {nowBrasilia.timeStr}
                  </div>
                </div>
              </div>

              {/* Motivo / Descrição */}
              <div className="space-y-2">
                <label
                  htmlFor="mov-reason"
                  className="block text-sm font-medium text-[#333333]"
                >
                  Motivo ou descrição
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setReasonInput(sug)}
                      className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${
                        reasonInput === sug
                          ? 'border-[#0078D4] bg-[#EFF6FC] text-[#0078D4]'
                          : 'border-[#E1E5EA] bg-[#F5F6F8] text-[#707070] hover:text-[#333333]'
                      }`}
                    >
                      {sug}
                    </button>
                  ))}
                </div>
                <input
                  id="mov-reason"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.MOVEMENT_REASON_MAX}
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="Digite ou selecione o motivo da movimentação"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E1E5EA] text-sm text-[#333333] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E1E5EA]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 rounded-md border border-[#E1E5EA] text-sm font-medium text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting ? 'Salvando...' : 'Salvar Movimentação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation with Audit Reason */}
      {deletingMovement && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[#E1E5EA] rounded-lg shadow-lg p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#333333]">
              Excluir movimentação do caixa
            </h3>
            <p className="text-sm text-[#707070] leading-relaxed">
              Confirmar exclusão de{' '}
              <strong className="text-[#333333]">
                {deletingMovement.type === 'entry' ? 'Entrada' : 'Saída'} (
                {formatBRL(deletingMovement.amount)})
              </strong>{' '}
              — {deletingMovement.reason}? A operação será registrada na trilha de auditoria.
            </p>
            <div>
              <label
                htmlFor="audit-delete-reason"
                className="block text-xs font-medium text-[#333333] mb-1"
              >
                Motivo da exclusão (para auditoria)
              </label>
              <input
                id="audit-delete-reason"
                type="text"
                maxLength={200}
                value={auditNoteInput}
                onChange={(e) => setAuditNoteInput(e.target.value)}
                placeholder="Motivo da exclusão"
                className="w-full px-3 py-2 rounded-md border border-[#E1E5EA] text-sm text-[#333333] focus:outline-none focus:border-[#0078D4]"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingMovement(null)}
                disabled={submitting}
                className="px-4 py-2 rounded-md border border-[#E1E5EA] text-sm font-medium text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={submitting}
                className="px-4 py-2 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Excluindo...' : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
