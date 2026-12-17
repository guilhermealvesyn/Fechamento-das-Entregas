import { FormEvent, useEffect, useState } from 'react';
import { Check, Edit3, Plus, Power, Trash2, Users, X } from 'lucide-react';
import { DeliveryPerson, FIELD_LIMITS } from '../types/pos';

interface DeliveryPeopleModalProps {
  isOpen: boolean;
  deliveryPeople: DeliveryPerson[];
  onClose: () => void;
  onCreatePerson: (name: string) => Promise<DeliveryPerson>;
  onUpdatePerson: (personId: string, newName: string) => Promise<void>;
  onTogglePersonStatus: (personId: string, nextActive: boolean) => Promise<void>;
  onDeletePerson: (personId: string) => Promise<void>;
  onCreated?: (person: DeliveryPerson) => void;
}

export function DeliveryPeopleModal({
  isOpen,
  deliveryPeople,
  onClose,
  onCreatePerson,
  onUpdatePerson,
  onTogglePersonStatus,
  onDeletePerson,
  onCreated,
}: DeliveryPeopleModalProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNewName('');
    setEditingId(null);
    setEditingName('');
    setConfirmDeleteId(null);
    setErrorMsg(null);
    setSubmitting(false);
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const clean = newName.trim();
    if (clean.length < FIELD_LIMITS.DELIVERY_PERSON_MIN) {
      setErrorMsg('Informe o nome do entregador (mínimo 2 caracteres).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onCreatePerson(clean);
      setNewName('');
      onCreated?.(created);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Erro ao cadastrar entregador.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(personId: string) {
    setErrorMsg(null);
    const clean = editingName.trim();
    if (clean.length < FIELD_LIMITS.DELIVERY_PERSON_MIN) {
      setErrorMsg('Informe o nome do entregador (mínimo 2 caracteres).');
      return;
    }

    setSubmitting(true);
    try {
      await onUpdatePerson(personId, clean);
      setEditingId(null);
      setEditingName('');
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Erro ao atualizar entregador.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(person: DeliveryPerson) {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onTogglePersonStatus(person.id, !person.active);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Erro ao alterar status.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(personId: string) {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onDeletePerson(personId);
      setConfirmDeleteId(null);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Erro ao excluir entregador.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-people-modal-title"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-white border border-[#E1E5EA] rounded-lg shadow-lg overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-[#E1E5EA] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#EFF6FC] text-[#0078D4] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="delivery-people-modal-title"
                className="text-base font-semibold text-[#333333]"
              >
                Cadastro de Entregadores
              </h2>
              <p className="text-xs text-[#707070]">
                Padronize os nomes para evitar divergências nos fechamentos e relatórios.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fechar cadastro de entregadores"
            className="p-1.5 rounded-md text-[#707070] hover:text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleCreate} className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setErrorMsg(null);
              }}
              maxLength={FIELD_LIMITS.DELIVERY_PERSON_MAX}
              placeholder="Nome completo do entregador..."
              aria-label="Nome do novo entregador"
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-md border border-[#E1E5EA] bg-white text-sm text-[#333333] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-60 text-white text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Cadastrar
            </button>
          </form>

          <div className="border border-[#E1E5EA] rounded-md overflow-hidden">
            {deliveryPeople.length === 0 ? (
              <div className="px-4 py-8 text-center space-y-1">
                <p className="text-sm font-medium text-[#333333]">
                  Nenhum entregador cadastrado ainda
                </p>
                <p className="text-xs text-[#707070]">
                  Adicione os entregadores acima para selecioná-los rapidamente na abertura do caixa.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E1E5EA] max-h-72 overflow-y-auto">
                {deliveryPeople.map((person) => {
                  const isEditing = editingId === person.id;
                  const isConfirmingDelete = confirmDeleteId === person.id;
                  return (
                    <div
                      key={person.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                        person.active ? 'bg-white' : 'bg-[#FAFBFC]'
                      }`}
                    >
                      {isEditing ? (
                        <div className="flex-1 flex items-center gap-2 min-w-0">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            maxLength={FIELD_LIMITS.DELIVERY_PERSON_MAX}
                            aria-label={`Editar nome de ${person.name}`}
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-[#0078D4] text-sm text-[#333333] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleSaveEdit(person.id)}
                            aria-label="Salvar nome"
                            className="p-1.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => {
                              setEditingId(null);
                              setEditingName('');
                            }}
                            aria-label="Cancelar edição"
                            className="p-1.5 rounded-md border border-[#E1E5EA] text-[#707070] hover:bg-[#F5F6F8] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isConfirmingDelete ? (
                        <div className="flex-1 flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#B91C1C] font-medium truncate">
                            Excluir &ldquo;{person.name}&rdquo;?
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded border border-[#E1E5EA] bg-white text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleDelete(person.id)}
                              className="px-2.5 py-1 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold cursor-pointer"
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium truncate ${
                                person.active
                                  ? 'text-[#333333]'
                                  : 'text-[#9CA3AF] line-through'
                              }`}
                            >
                              {person.name}
                            </p>
                            {!person.active && (
                              <p className="text-[11px] text-[#707070]">
                                Inativo (oculto na abertura do caixa)
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setEditingId(person.id);
                                setEditingName(person.name);
                              }}
                              title="Editar nome"
                              aria-label={`Editar ${person.name}`}
                              className="p-1.5 rounded-md text-[#707070] hover:text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleToggle(person)}
                              title={person.active ? 'Inativar entregador' : 'Reativar entregador'}
                              aria-label={
                                person.active
                                  ? `Inativar ${person.name}`
                                  : `Reativar ${person.name}`
                              }
                              className={`p-1.5 rounded-md hover:bg-[#F5F6F8] cursor-pointer ${
                                person.active ? 'text-[#707070]' : 'text-[#16A34A]'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(person.id);
                              }}
                              title="Excluir entregador"
                              aria-label={`Excluir ${person.name}`}
                              className="p-1.5 rounded-md text-[#707070] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E1E5EA] bg-[#FAFBFC] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] text-xs font-semibold text-[#333333] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
