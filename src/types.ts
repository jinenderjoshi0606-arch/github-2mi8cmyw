export type BillingMode = 'retail' | 'wholesale';
export type GstMode = 'gst' | 'non_gst';
export type ProductCategory =
  | 'Silver Jewellery'
  | 'Silver Coins'
  | 'Silver Articles'
  | 'Gift Items';
export type PurityGrade = '999' | '925' | '800' | '750';
export type MakingType = 'per_gram' | 'flat' | 'percent';
export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Credit (Udhar)';
export type PaymentStatus = 'Paid' | 'Partial' | 'Udhar';
export type Language = 'en' | 'hi';
export type AppTab = 'new-bill' | 'bills' | 'stock' | 'customers' | 'reports';

export interface SilverRates {
  rate999PerGram: number;
  rate925PerGram: number;
  rate800PerGram: number;
  rate750PerGram: number;
  purchaseCost999PerGram: number;
  updatedAt: string;
  history: Array<{
    date: string;
    rate999: number;
    rate925: number;
  }>;
}

export interface ShopProfile {
  shopName: string;
  tagline: string;
  phone: string;
  address: string;
  gstin: string;
  defaultGstPercent: number;
  upiId: string;
}

export interface StockItem {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  purity: PurityGrade;
  hsnCode: string;
  pieceWeightGrams: number;
  quantity: number;
  totalWeightGrams: number;
  makingType: MakingType;
  retailMakingValue: number;
  wholesaleMakingValue: number;
  purchaseCostPerGram: number;
  lowStockThreshold: number;
  updatedAt: string;
}

export interface BillLineItem {
  id: string;
  stockItemId?: string;
  name: string;
  category: ProductCategory;
  purity: PurityGrade;
  hsnCode: string;
  quantity: number;
  grossWeight: number;
  lessWeight: number;
  netWeight: number;
  ratePerGram: number;
  makingType: MakingType;
  makingRate: number;
  makingAmount: number;
  silverAmount: number;
  lineTotal: number;
  costAmount: number;
}

export interface Bill {
  id: string;
  invoiceNumber: string;
  date: string;
  billingMode: BillingMode;
  gstMode: GstMode;
  customerId?: string;
  customerName: string;
  customerMobile: string;
  customerAddress?: string;
  customerGstin?: string;
  items: BillLineItem[];
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  gstPercent: number;
  cgstAmount: number;
  sgstAmount: number;
  invoiceTotal: number;
  oldSilverWeight: number;
  oldSilverAmount: number;
  grandTotal: number;
  paidAmount: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalCost: number;
  estimatedProfit: number;
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  type: BillingMode;
  address?: string;
  gstin?: string;
  totalSpent: number;
  totalBills: number;
  udharBalance: number;
  lastBillDate?: string;
  createdAt: string;
}

export interface StoreState {
  shopProfile: ShopProfile;
  rates: SilverRates;
  stock: StockItem[];
  bills: Bill[];
  customers: Customer[];
  language: Language;
}
