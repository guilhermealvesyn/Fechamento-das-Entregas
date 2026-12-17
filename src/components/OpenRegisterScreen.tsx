import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, FileText, Truck, UserCheck } from 'lucide-react';
import { CashClosing, DeliveryPerson, FIELD_LIMITS } from '../types/pos';
import { formatBRL, getBrasiliaIsoDate } from '../utils/formatters';

interface OpenRegisterScreenProps {
  lastClosing?: CashClosing | null;
  deliveryPeople: DeliveryPerson[];
  onOpenDriversModal: () => void;
  onOpenRegister: (data: {
    responsibleName: string;
    deliveryPersonName: string;
    referenceDateIso: string;
    notes: string;
  }) => Promise<void>;
}

export function OpenRegisterScreen({
  lastClosing,
  deliveryPeople,
  onOpenDriversModal,
  onOpenRegister,
}: OpenRegisterScreenProps) {
  const [responsibleName, setResponsibleName] = useState('');
  const [selectedDeliveryName, setSelectedDeliveryName] = useState('');
  const [referenceDateIso, setReferenceDateIso] = useState(() => getBrasiliaIsoDate());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeDrivers = useMemo(
    () => deliveryPeople.filter((p) => p.active),
    [deliveryPeople]
  );

  const prevActiveCountRef = useRef(activeDrivers.length);
  useEffect(() => {
    if (
      prevActiveCountRef.current === 0 &&
      activeDrivers.length > 0 &&
      !selectedDeliveryName
    ) {
      setSelectedDeliveryName(activeDrivers[0].name);
    }
    prevActiveCountRef.current = activeDrivers.length;
  }, [activeDrivers, selectedDeliveryName]);

  const effectiveSelectedDriver = activeDrivers.some(
    (d) => d.name === selectedDeliveryName
  )
    ? selectedDeliveryName
    : '';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanResp = responsibleName.trim();
    if (cleanResp.length < FIELD_LIMITS.RESPONSIBLE_MIN) {
      setErrorMsg('Informe o nome de quem está realizando o fechamento.');
      return;
    }

    const cleanDelivery = effectiveSelectedDriver.trim();
    if (cleanDelivery.length < FIELD_LIMITS.DELIVERY_PERSON_MIN) {
      setErrorMsg(
        activeDrivers.length === 0
          ? 'Cadastre ao menos um entregador no botão "Entregadores" no canto superior direito antes de iniciar.'
          : 'Selecione o entregador na lista.'
      );
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(referenceDateIso)) {
      setErrorMsg('Informe uma data válida a que se refere o caixa.');
      return;
    }

    setSubmitting(true);
    try {
      await onOpenRegister({
        responsibleName: cleanResp,
        deliveryPersonName: cleanDelivery,
        referenceDateIso,
        notes: notes.trim(),
      });
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Erro ao iniciar o caixa das entregas. Tente novamente.'
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center py-2 sm:py-6 gap-4">
      {lastClosing && (
        <div
          role="status"
          className="w-full max-w-lg bg-white border border-[#16A34A]/40 rounded-lg p-4 shadow-sm flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-md bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-xs space-y-0.5">
            <p className="font-semibold text-[#333333]">
              Fechamento anterior salvo ({lastClosing.differenceStatus})
            </p>
            <p className="text-[#707070] font-mono-tabular">
              {lastClosing.deliveryPersonName ? `Entregador: ${lastClosing.deliveryPersonName} · ` : ''}
              Ref.: {lastClosing.referenceDateBrasilia || lastClosing.closingDateBrasilia} · Contado:{' '}
              {formatBRL(lastClosing.countedCashBalance)} · Esperado:{' '}
              {formatBRL(lastClosing.expectedCashBalance)}
            </p>
          </div>
        </div>
      )}

      <div className="w-full max-w-lg bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E1E5EA]">
          <h1 className="text-xl font-semibold text-[#333333]">
            Abertura do Caixa das Entregas
          </h1>
          <p className="text-sm text-[#707070] mt-1">
            Informe quem está fechando o caixa, selecione o entregador e a data de referência das entregas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="closing-responsible-name"
              className="block text-sm font-medium text-[#333333] mb-1.5"
            >
              Nome de quem está fechando
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-[#707070] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="closing-responsible-name"
                type="text"
                required
                minLength={FIELD_LIMITS.RESPONSIBLE_MIN}
                maxLength={FIELD_LIMITS.RESPONSIBLE_MAX}
                value={responsibleName}
                onChange={(e) => setResponsibleName(e.target.value)}
                placeholder="Nome do responsável pela conferência"
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white text-sm text-[#333333] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="delivery-person-select"
                className="text-sm font-medium text-[#333333]"
              >
                Nome do entregador
              </label>
              {activeDrivers.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenDriversModal}
                  className="text-xs font-medium text-[#0078D4] hover:underline cursor-pointer"
                >
                  + Cadastrar entregador
                </button>
              )}
            </div>
            <div className="relative">
              <Truck className="w-4 h-4 text-[#707070] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="delivery-person-select"
                required
                value={effectiveSelectedDriver}
                onChange={(e) => {
                  setSelectedDeliveryName(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white text-sm text-[#333333] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-colors"
              >
                <option value="">
                  {activeDrivers.length === 0
                    ? 'Nenhum entregador cadastrado'
                    : 'Selecione o entregador...'}
                </option>
                {activeDrivers.map((driver) => (
                  <option key={driver.id} value={driver.name}>
                    {driver.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="reference-date"
              className="block text-sm font-medium text-[#333333] mb-1.5"
            >
              Data a que se refere o caixa
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#707070] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reference-date"
                type="date"
                required
                value={referenceDateIso}
                onChange={(e) => setReferenceDateIso(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white font-mono-tabular text-sm font-medium text-[#333333] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="register-notes"
                className="text-sm font-medium text-[#333333]"
              >
                Observações (opcional)
              </label>
              <span className="text-xs text-[#707070] tabular-nums">
                {notes.length}/{FIELD_LIMITS.NOTES_MAX}
              </span>
            </div>
            <div className="relative">
              <FileText className="w-4 h-4 text-[#707070] absolute left-3.5 top-3 pointer-events-none" />
              <textarea
                id="register-notes"
                rows={3}
                maxLength={FIELD_LIMITS.NOTES_MAX}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex.: Observações sobre a rota, entregas pendentes ou adiantamentos."
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-[#E1E5EA] bg-white text-sm text-[#333333] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 transition-colors resize-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-60 text-white text-sm font-semibold tracking-wide transition-colors shadow-sm cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              {submitting ? 'INICIANDO CAIXA...' : 'INICIAR CAIXA DE ENTREGAS'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
