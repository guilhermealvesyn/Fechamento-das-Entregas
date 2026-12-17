import { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Clock,
  Download,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react';
import { DeliveryPeopleModal } from './components/DeliveryPeopleModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExportarDadosWorkspace } from './components/ExportarDadosWorkspace';
import { FechamentoWorkspace } from './components/FechamentoWorkspace';
import { HistoricoWorkspace } from './components/HistoricoWorkspace';
import { OpenRegisterScreen } from './components/OpenRegisterScreen';
import { VendaWorkspace } from './components/VendaWorkspace';
import {
  closeCashRegister,
  createBrand,
  createCashMovement,
  createDeliveryPerson,
  createProduct,
  deleteBrand,
  deleteCashMovement,
  deleteDeliveryPerson,
  deleteProduct,
  ensurePaymentMethods,
  fetchOpenCashRegister,
  fetchSaleItemsForSales,
  finalizeSale,
  openCashRegister,
  reorderProducts,
  subscribeBrands,
  subscribeCashMovementAudits,
  subscribeCashMovements,
  subscribeDeliveryPeople,
  subscribeProducts,
  subscribeRegisterSales,
  toggleDeliveryPersonStatus,
  toggleProductStatus,
  updateBrand,
  updateDeliveryPerson,
  updateProduct,
} from './services/posService';
import {
  Brand,
  CartItem,
  CashClosing,
  CashMovement,
  CashMovementAudit,
  CashRegister,
  DeliveryPerson,
  MainTab,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
} from './types/pos';

const LOCAL_OPERATOR_ID = 'local_pdv';

function PosApplication() {
  const [initializingSession, setInitializingSession] = useState(true);
  const [cashRegister, setCashRegister] = useState<CashRegister | null>(null);
  const [lastClosing, setLastClosing] = useState<CashClosing | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [deliveryPeople, setDeliveryPeople] = useState<DeliveryPerson[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [registerSales, setRegisterSales] = useState<Sale[]>([]);
  const [saleItemsBySaleId, setSaleItemsBySaleId] = useState<Record<string, SaleItem[]>>({});
  const [loadingSaleItems, setLoadingSaleItems] = useState(false);
  const saleItemsCacheRef = useRef<Record<string, SaleItem[]>>({});
  const [cashMovements, setCashMovements] = useState<CashMovement[]>([]);
  const [cashAudits, setCashAudits] = useState<CashMovementAudit[]>([]);

  const [activeTab, setActiveTab] = useState<MainTab>('abrir');
  const [driversModalOpen, setDriversModalOpen] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function bootstrapLocalSession() {
      setInitializingSession(true);
      setSessionError(null);
      try {
        const [openReg, methods] = await Promise.all([
          fetchOpenCashRegister(LOCAL_OPERATOR_ID),
          ensurePaymentMethods(LOCAL_OPERATOR_ID),
        ]);
        if (!cancelled) {
          setCashRegister(openReg);
          setPaymentMethods(methods);
          setActiveTab(openReg ? 'venda' : 'abrir');
        }
      } catch (error) {
        if (!cancelled) {
          setSessionError(
            error instanceof Error
              ? error.message
              : 'Erro ao carregar dados iniciais do caixa.'
          );
        }
      } finally {
        if (!cancelled) {
          setInitializingSession(false);
        }
      }
    }

    bootstrapLocalSession();
    const unsubDeliveryPeople = subscribeDeliveryPeople(
      LOCAL_OPERATOR_ID,
      setDeliveryPeople
    );
    return () => {
      cancelled = true;
      unsubDeliveryPeople();
    };
  }, []);

  const openRegisterId = cashRegister?.id || null;
  useEffect(() => {
    if (!openRegisterId) {
      setRegisterSales([]);
      setSaleItemsBySaleId({});
      saleItemsCacheRef.current = {};
      setCashMovements([]);
      setCashAudits([]);
      return;
    }
    const unsubBrands = subscribeBrands(LOCAL_OPERATOR_ID, setBrands);
    const unsubProducts = subscribeProducts(LOCAL_OPERATOR_ID, setProducts);
    const unsubSales = subscribeRegisterSales(
      LOCAL_OPERATOR_ID,
      openRegisterId,
      setRegisterSales
    );
    const unsubMovements = subscribeCashMovements(
      LOCAL_OPERATOR_ID,
      openRegisterId,
      setCashMovements
    );
    const unsubAudits = subscribeCashMovementAudits(
      LOCAL_OPERATOR_ID,
      openRegisterId,
      setCashAudits
    );
    return () => {
      unsubBrands();
      unsubProducts();
      unsubSales();
      unsubMovements();
      unsubAudits();
    };
  }, [openRegisterId]);

  useEffect(() => {
    if (!openRegisterId || registerSales.length === 0) return;
    const pendingIds = registerSales
      .filter((s) => !saleItemsCacheRef.current[s.id])
      .map((s) => s.id);
    if (pendingIds.length === 0) return;

    let cancelled = false;
    setLoadingSaleItems(true);
    fetchSaleItemsForSales(LOCAL_OPERATOR_ID, pendingIds, saleItemsCacheRef.current)
      .then((updatedMap) => {
        if (!cancelled) {
          saleItemsCacheRef.current = updatedMap;
          setSaleItemsBySaleId(updatedMap);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('Erro ao carregar itens das vendas:', error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSaleItems(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [openRegisterId, registerSales]);

  async function handleOpenRegister(data: {
    responsibleName: string;
    deliveryPersonName: string;
    referenceDateIso: string;
    notes: string;
  }) {
    const created = await openCashRegister(LOCAL_OPERATOR_ID, data);
    setLastClosing(null);
    setCashRegister(created);
    setActiveTab('venda');
  }

  if (initializingSession) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E1E5EA] rounded-lg px-8 py-6 shadow-sm text-center space-y-2">
          <div className="w-10 h-10 rounded-md bg-[#EFF6FC] text-[#0078D4] flex items-center justify-center mx-auto">
            <Truck className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[#333333]">Fechamento das Entregas</p>
          <p className="text-xs text-[#707070]">Carregando ambiente local do sistema...</p>
        </div>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#E1E5EA] rounded-lg p-6 shadow-sm space-y-4">
          <h1 className="text-base font-semibold text-[#333333]">
            Erro ao inicializar sessão
          </h1>
          <p className="text-sm text-[#707070] break-words">{sessionError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-md bg-[#0078D4] hover:bg-[#106EBE] text-white text-sm font-medium cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  const navTabs: { id: MainTab; label: string; icon: typeof ShoppingCart }[] =
    cashRegister
      ? [
          { id: 'venda', label: 'VENDA', icon: ShoppingCart },
          { id: 'fechamento', label: 'FECHAMENTO', icon: Calculator },
          { id: 'historico', label: 'HISTÓRICO', icon: Clock },
          { id: 'exportar', label: 'EXPORTAR DADOS', icon: Download },
        ]
      : [
          { id: 'abrir', label: 'ABRIR CAIXA', icon: Truck },
          { id: 'historico', label: 'HISTÓRICO', icon: Clock },
          { id: 'exportar', label: 'EXPORTAR DADOS', icon: Download },
        ];

  const effectiveTab: MainTab = cashRegister
    ? activeTab === 'abrir'
      ? 'venda'
      : activeTab
    : activeTab === 'historico' || activeTab === 'exportar'
      ? activeTab
      : 'abrir';

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col">
      <header className="bg-white border-b border-[#E1E5EA] sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-md bg-[#0078D4] text-white flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <span className="text-base font-semibold text-[#333333] tracking-tight">
              Fechamento das Entregas
            </span>
          </div>

          <nav
            aria-label="Navegação principal do sistema"
            className="hidden md:flex items-center gap-1"
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#EFF6FC] text-[#0078D4]'
                      : 'text-[#707070] hover:text-[#333333] hover:bg-[#F5F6F8]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 min-w-0">
            {cashRegister && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#707070] min-w-0">
                <span className="font-medium text-[#333333] truncate max-w-[140px]">
                  {cashRegister.deliveryPersonName || cashRegister.responsibleName}
                </span>
                {cashRegister.referenceDateBrasilia && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular whitespace-nowrap">
                      Ref.: {cashRegister.referenceDateBrasilia}
                    </span>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setDriversModalOpen(true)}
              title="Cadastrar ou gerenciar entregadores"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E1E5EA] bg-white hover:bg-[#F5F6F8] text-xs font-medium text-[#707070] hover:text-[#333333] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Entregadores</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Navegação principal móvel"
          className="md:hidden border-t border-[#E1E5EA] px-3 py-1.5 flex items-center gap-1 overflow-x-auto bg-white"
        >
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = effectiveTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#EFF6FC] text-[#0078D4]'
                    : 'text-[#707070] hover:text-[#333333]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
        {effectiveTab === 'abrir' && !cashRegister && (
          <OpenRegisterScreen
            lastClosing={lastClosing}
            deliveryPeople={deliveryPeople}
            onOpenDriversModal={() => setDriversModalOpen(true)}
            onOpenRegister={handleOpenRegister}
          />
        )}

        {effectiveTab === 'venda' && cashRegister && (
          <VendaWorkspace
            products={products}
            brands={brands}
            paymentMethods={paymentMethods}
            cashRegister={cashRegister}
            onCreateBrand={async (name) => {
              await createBrand(LOCAL_OPERATOR_ID, name);
            }}
            onUpdateBrand={async (brandId, newName) => {
              await updateBrand(LOCAL_OPERATOR_ID, brandId, newName, products);
            }}
            onDeleteBrand={async (brandId) => {
              await deleteBrand(LOCAL_OPERATOR_ID, brandId, products);
            }}
            onCreateProduct={async (input) => {
              await createProduct(LOCAL_OPERATOR_ID, input);
            }}
            onUpdateProduct={async (productId, input) => {
              await updateProduct(productId, input);
            }}
            onToggleProductStatus={async (productId, nextStatus) => {
              await toggleProductStatus(productId, nextStatus);
            }}
            onDeleteProduct={async (productId) => {
              await deleteProduct(productId);
            }}
            onReorderProducts={async (orderedProductIds) => {
              await reorderProducts(orderedProductIds);
            }}
            onFinalizeSale={async (
              cartItems: CartItem[],
              paymentMethod: PaymentMethod
            ) => {
              const receipt = await finalizeSale(
                LOCAL_OPERATOR_ID,
                cashRegister,
                cartItems,
                paymentMethod
              );
              const cachedItems: SaleItem[] = receipt.items.map((item, idx) => ({
                id: `local_${idx}_${item.productId}`,
                ownerId: LOCAL_OPERATOR_ID,
                saleId: receipt.saleId,
                productId: item.productId,
                productName: item.productName,
                brandName: item.brandName,
                productCode: item.productCode,
                unitPrice: item.unitPrice,
                quantity: item.quantity,
                subtotal: item.subtotal,
              }));
              const nextMap = {
                ...saleItemsCacheRef.current,
                [receipt.saleId]: cachedItems,
              };
              saleItemsCacheRef.current = nextMap;
              setSaleItemsBySaleId(nextMap);
              return receipt;
            }}
          />
        )}

        {effectiveTab === 'fechamento' && cashRegister && (
          <FechamentoWorkspace
            cashRegister={cashRegister}
            sales={registerSales}
            saleItemsBySaleId={saleItemsBySaleId}
            loadingSaleItems={loadingSaleItems}
            movements={cashMovements}
            audits={cashAudits}
            onCreateMovement={async (input) => {
              await createCashMovement(LOCAL_OPERATOR_ID, cashRegister, input);
            }}
            onDeleteMovement={async (movement, auditReason) => {
              await deleteCashMovement(
                LOCAL_OPERATOR_ID,
                cashRegister,
                movement,
                auditReason
              );
            }}
            onCloseRegister={async (
              totals,
              productSummaries,
              countedCashBalance,
              differenceNotes
            ) => {
              const closing = await closeCashRegister(
                LOCAL_OPERATOR_ID,
                cashRegister,
                totals,
                productSummaries,
                countedCashBalance,
                differenceNotes
              );
              setLastClosing(closing);
              setCashRegister(null);
              setActiveTab('abrir');
            }}
          />
        )}

        {effectiveTab === 'historico' && (
          <HistoricoWorkspace uid={LOCAL_OPERATOR_ID} />
        )}

        {effectiveTab === 'exportar' && (
          <ExportarDadosWorkspace uid={LOCAL_OPERATOR_ID} />
        )}
      </main>

      <DeliveryPeopleModal
        isOpen={driversModalOpen}
        deliveryPeople={deliveryPeople}
        onClose={() => setDriversModalOpen(false)}
        onCreatePerson={async (name) => {
          return createDeliveryPerson(LOCAL_OPERATOR_ID, name);
        }}
        onUpdatePerson={async (personId, newName) => {
          await updateDeliveryPerson(personId, newName);
        }}
        onTogglePersonStatus={async (personId, nextActive) => {
          await toggleDeliveryPersonStatus(personId, nextActive);
        }}
        onDeletePerson={async (personId) => {
          await deleteDeliveryPerson(personId);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PosApplication />
    </ErrorBoundary>
  );
}
