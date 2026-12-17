export interface LocalTimestamp {
  seconds: number;
  nanoseconds: number;
  toMillis: () => number;
}

export type Timestamp = LocalTimestamp;

export const NO_BRAND_LABEL = 'SEM MARCA';

export const FIELD_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  RESPONSIBLE_MIN: 2,
  RESPONSIBLE_MAX: 100,
  DELIVERY_PERSON_MIN: 2,
  DELIVERY_PERSON_MAX: 100,
  INITIAL_BALANCE_MAX: 10000000,
  NOTES_MAX: 500,
  BRAND_NAME_MIN: 1,
  BRAND_NAME_MAX: 80,
  PRODUCT_NAME_MIN: 1,
  PRODUCT_NAME_MAX: 120,
  PRODUCT_PRICE_MAX: 1000000,
  PRODUCT_CODE_MAX: 60,
  SALE_ITEMS_MAX: 10000,
  SALE_TOTAL_MAX: 10000000,
  MOVEMENT_REASON_MAX: 200,
  MOVEMENT_AMOUNT_MAX: 10000000,
  DIFFERENCE_NOTES_MAX: 500,
} as const;

export type MainTab = 'abrir' | 'venda' | 'fechamento' | 'historico' | 'exportar';
export type VendaSection = 'pdv' | 'produtos' | 'marcas';

export type PaymentMethodName =
  | 'Dinheiro'
  | 'Pix'
  | 'Débito'
  | 'Crédito'
  | 'Cheque'
  | 'Faturado'
  | 'Vale'
  | 'Bonificação';

export const FINANCIAL_PAYMENT_METHODS: PaymentMethodName[] = [
  'Dinheiro',
  'Pix',
  'Débito',
  'Crédito',
  'Cheque',
  'Faturado',
];

export interface DefaultPaymentMethodSpec {
  code: string;
  name: PaymentMethodName;
  sortOrder: number;
}

export const DEFAULT_PAYMENT_METHODS: DefaultPaymentMethodSpec[] = [
  { code: 'dinheiro', name: 'Dinheiro', sortOrder: 1 },
  { code: 'pix', name: 'Pix', sortOrder: 2 },
  { code: 'debito', name: 'Débito', sortOrder: 3 },
  { code: 'credito', name: 'Crédito', sortOrder: 4 },
  { code: 'cheque', name: 'Cheque', sortOrder: 5 },
  { code: 'faturado', name: 'Faturado', sortOrder: 6 },
  { code: 'vale', name: 'Vale', sortOrder: 7 },
  { code: 'bonificacao', name: 'Bonificação', sortOrder: 8 },
];

export interface CashRegister {
  id: string;
  ownerId: string;
  responsibleName: string;
  deliveryPersonName: string;
  referenceDateIso: string;
  referenceDateBrasilia: string;
  initialBalance: number;
  notes: string;
  status: 'open' | 'closed';
  openedAtFormatted: string;
  openedAt?: Timestamp;
  updatedAt?: Timestamp;
  closedAt?: Timestamp;
}

export interface Brand {
  id: string;
  ownerId: string;
  name: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DeliveryPerson {
  id: string;
  ownerId: string;
  name: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Product {
  id: string;
  ownerId: string;
  name: string;
  brandId: string;
  brandName: string;
  price: number;
  code: string;
  status: 'active' | 'inactive';
  sortOrder?: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PaymentMethod {
  id: string;
  ownerId: string;
  name: PaymentMethodName;
  code: string;
  sortOrder: number;
  active: boolean;
  createdAt?: Timestamp;
}

export interface CartItem {
  productId: string;
  productName: string;
  brandName: string;
  productCode: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  ownerId: string;
  cashRegisterId: string;
  cashRegisterResponsible: string;
  paymentMethodId: string;
  paymentMethodName: PaymentMethodName;
  totalItems: number;
  totalAmount: number;
  saleDateBrasilia: string;
  saleTimeBrasilia: string;
  createdAt?: Timestamp;
}

export interface SaleItem {
  id: string;
  ownerId: string;
  saleId: string;
  productId: string;
  productName: string;
  brandName: string;
  productCode: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  createdAt?: Timestamp;
}

export interface CompletedSaleReceipt {
  saleId: string;
  totalItems: number;
  totalAmount: number;
  paymentMethodName: PaymentMethodName;
  saleDateBrasilia: string;
  saleTimeBrasilia: string;
  items: CartItem[];
}

export type CashMovementType = 'entry' | 'withdrawal';

export interface CashMovement {
  id: string;
  ownerId: string;
  cashRegisterId: string;
  type: CashMovementType;
  amount: number;
  reason: string;
  dateBrasilia: string;
  timeBrasilia: string;
  createdAt?: Timestamp;
}

export interface CashMovementAudit {
  id: string;
  ownerId: string;
  cashRegisterId: string;
  movementId: string;
  action: 'create' | 'delete' | 'close_register';
  movementType: 'entry' | 'withdrawal' | 'closing';
  amount: number;
  reason: string;
  performedAtBrasilia: string;
  createdAt?: Timestamp;
}

export type DifferenceStatus =
  | 'CAIXA CONFERIDO'
  | 'SOBRA DE CAIXA'
  | 'FALTA DE CAIXA';

export interface ProductSalesSummary {
  productId: string;
  productName: string;
  brandName: string;
  referenceUnitPrice: number;
  hasVariablePrice: boolean;
  totalQuantity: number;
  totalAmount: number;
}

export interface ClosingTotals {
  initialBalance: number;
  cashSalesTotal: number;
  pixSalesTotal: number;
  debitSalesTotal: number;
  creditSalesTotal: number;
  checkSalesTotal: number;
  billedSalesTotal: number;
  voucherSalesCount: number;
  voucherItemsCount: number;
  voucherSalesTotal: number;
  bonusSalesCount: number;
  bonusSalesTotal: number;
  totalSalesCount: number;
  totalSalesRevenue: number;
  totalEntries: number;
  totalWithdrawals: number;
  expectedCashBalance: number;
  totalFinancialMovements: number;
}

export interface CashClosing {
  id: string;
  ownerId: string;
  cashRegisterId: string;
  responsibleName: string;
  deliveryPersonName?: string;
  referenceDateIso?: string;
  referenceDateBrasilia?: string;
  openedAtFormatted: string;
  closingDateBrasilia: string;
  closingTimeBrasilia: string;
  initialBalance: number;
  cashSalesTotal: number;
  pixSalesTotal: number;
  debitSalesTotal: number;
  creditSalesTotal: number;
  checkSalesTotal: number;
  billedSalesTotal: number;
  voucherSalesCount: number;
  voucherSalesTotal: number;
  bonusSalesCount: number;
  bonusSalesTotal: number;
  totalSalesCount: number;
  totalSalesRevenue: number;
  totalEntries: number;
  totalWithdrawals: number;
  expectedCashBalance: number;
  countedCashBalance: number;
  differenceAmount: number;
  differenceStatus: DifferenceStatus;
  differenceNotes: string;
  totalFinancialMovements: number;
  createdAt?: Timestamp;
}

export interface CashClosingDetail {
  closing: CashClosing;
  sales: Sale[];
  saleItemsBySaleId: Record<string, SaleItem[]>;
  movements: CashMovement[];
  audits: CashMovementAudit[];
  productSummaries: ProductSalesSummary[];
}

export interface MonthlyExportReport {
  monthIso: string;
  monthLabel: string;
  deliveryPersonName?: string;
  responsibleNames: string[];
  closingsCount: number;
  totalSalesCount: number;
  totalProductsQuantity: number;
  productSummaries: ProductSalesSummary[];
  cashSalesTotal: number;
  pixSalesTotal: number;
  debitSalesTotal: number;
  creditSalesTotal: number;
  checkSalesTotal: number;
  billedSalesTotal: number;
  totalSalesRevenue: number;
  totalEntries: number;
  totalWithdrawals: number;
  totalFinancialMovements: number;
  voucherSalesCount: number;
  voucherItemsCount: number;
  bonusSalesCount: number;
  bonusSalesTotal: number;
}

