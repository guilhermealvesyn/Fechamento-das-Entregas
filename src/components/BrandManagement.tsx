import { FormEvent, useState } from 'react';
import { Edit3, Tag, Trash2, X } from 'lucide-react';
import { Brand, FIELD_LIMITS, NO_BRAND_LABEL, Product } from '../types/pos';

interface BrandManagementProps {
  brands: Brand[];
  products: Product[];
  onCreateBrand: (name: string) => Promise<void>;
  onUpdateBrand: (brandId: string, newName: string) => Promise<void>;
  onDeleteBrand: (brandId: string) => Promise<void>;
}

export function BrandManagement({
  brands,
  products,
  onCreateBrand,
  onUpdateBrand,
  onDeleteBrand,
}: BrandManagementProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingBrand, setDeletingBrand] = useState<Brand | null>(null);

  const noBrandCount = products.filter((p) => !p.brandId).length;

  function openCreateModal() {
    setEditingBrand(null);
    setNameInput('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(brand: Brand) {
    setEditingBrand(brand);
    setNameInput(brand.name);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const cleanName = nameInput.trim();
    if (!cleanName) {
      setFormError('Informe o nome da marca.');
      return;
    }

    const duplicate = brands.some(
      (b) =>
        b.name.toLowerCase() === cleanName.toLowerCase() &&
        b.id !== editingBrand?.id
    );
    if (duplicate) {
      setFormError('Já existe uma marca cadastrada com este nome.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingBrand) {
        await onUpdateBrand(editingBrand.id, cleanName);
      } else {
        await onCreateBrand(cleanName);
      }
      setModalOpen(false);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Erro ao salvar marca.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingBrand) return;
    setSubmitting(true);
    try {
      await onDeleteBrand(deletingBrand.id);
      setDeletingBrand(null);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Erro ao excluir marca.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E1E5EA] rounded-lg p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#333333]">
            Cadastro de Marcas e Categorias
          </h2>
          <p className="text-xs text-[#707070]">
            Organize as marcas disponíveis ao cadastrar e filtrar produtos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-md bg-[#0078D4] hover:bg-[#106EBE] text-white text-sm font-semibold transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          + ADICIONAR MARCA
        </button>
      </div>

      <div className="bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E1E5EA] bg-[#FAFBFC] text-xs font-semibold text-[#707070]">
              <th className="py-3 px-4">Marca / Categoria</th>
              <th className="py-3 px-4 text-right">Produtos vinculados</th>
              <th className="py-3 px-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E5EA] text-sm">
            <tr className="bg-[#FAFBFC]/60">
              <td className="py-3 px-4 font-medium text-[#333333]">
                {NO_BRAND_LABEL}
                <span className="ml-2 text-xs font-normal text-[#707070]">
                  · Opção padrão do sistema
                </span>
              </td>
              <td className="py-3 px-4 text-right font-mono-tabular text-[#707070]">
                {noBrandCount}
              </td>
              <td className="py-3 px-4 text-right text-xs text-[#707070]">
                Padrão
              </td>
            </tr>

            {brands.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-10 px-6 text-center">
                  <div className="w-10 h-10 rounded-lg bg-[#F5F6F8] text-[#707070] flex items-center justify-center mx-auto mb-2.5">
                    <Tag className="w-4 h-4" />
                  </div>
                  <p className="text-sm font-medium text-[#333333]">
                    Nenhuma marca personalizada cadastrada
                  </p>
                  <p className="text-xs text-[#707070] mt-1">
                    Use "+ ADICIONAR MARCA" para criar categorias para seus produtos.
                  </p>
                </td>
              </tr>
            ) : (
              brands.map((brand) => {
                const count = products.filter((p) => p.brandId === brand.id).length;
                return (
                  <tr key={brand.id} className="hover:bg-[#FAFBFC] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#333333]">
                      {brand.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#333333]">
                      {count}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(brand)}
                          aria-label={`Editar marca ${brand.name}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E1E5EA] text-xs font-medium text-[#333333] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingBrand(brand)}
                          aria-label={`Excluir marca ${brand.name}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E1E5EA] text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="brand-modal-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[#E1E5EA] rounded-lg shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E1E5EA] flex items-center justify-between">
              <h3 id="brand-modal-title" className="text-base font-semibold text-[#333333]">
                {editingBrand ? 'Editar Marca' : 'Adicionar Marca'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-[#707070] hover:text-[#333333] hover:bg-[#F5F6F8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="brand-name-input"
                  className="block text-sm font-medium text-[#333333] mb-1"
                >
                  Nome da marca / categoria
                </label>
                <input
                  id="brand-name-input"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.BRAND_NAME_MAX}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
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
                  {submitting ? 'Salvando...' : 'Salvar Marca'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingBrand && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[#E1E5EA] rounded-lg shadow-lg p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#333333]">
              Excluir marca
            </h3>
            <p className="text-sm text-[#707070] leading-relaxed">
              Deseja excluir a marca <strong className="text-[#333333]">{deletingBrand.name}</strong>? Todos os produtos vinculados continuarão cadastrados normalmente e passarão a ser identificados como <strong className="text-[#333333]">{NO_BRAND_LABEL}</strong>.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBrand(null)}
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
                {submitting ? 'Excluindo...' : 'Excluir Marca'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
