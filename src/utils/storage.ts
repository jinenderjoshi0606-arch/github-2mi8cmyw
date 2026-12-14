import type { StoreState, SilverRates, StockItem, Bill, Customer, ShopProfile } from '../types';

const STORAGE_KEY = 'silvora_traders_store_v1';

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function dateKeyDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export function createInitialSeedState(): StoreState {
  const shopProfile: ShopProfile = {
    shopName: 'Silvora Traders',
    tagline: '999 & 925 Hallmarked Silver Jewellery, Coins & Articles',
    phone: '9829012345',
    address: 'Shop 14, Johari Bazar, Jaipur, Rajasthan 302003',
    gstin: '08AABCS1429B1Z5',
    defaultGstPercent: 3,
    upiId: 'silvoratraders@upi',
  };

  const rates: SilverRates = {
    rate999PerGram: 102,
    rate925PerGram: 95,
    rate800PerGram: 82,
    rate750PerGram: 77,
    purchaseCost999PerGram: 97,
    updatedAt: new Date().toISOString(),
    history: [
      { date: dateKeyDaysAgo(4), rate999: 99.5, rate925: 92.5 },
      { date: dateKeyDaysAgo(3), rate999: 100.0, rate925: 93.0 },
      { date: dateKeyDaysAgo(2), rate999: 101.0, rate925: 94.0 },
      { date: dateKeyDaysAgo(1), rate999: 101.5, rate925: 94.5 },
      { date: dateKeyDaysAgo(0), rate999: 102.0, rate925: 95.0 },
    ],
  };

  const stock: StockItem[] = [
    {
      id: 'stk-1',
      sku: 'SLV-JW-101',
      name: 'Jodhpuri Fancy Payal (Pair)',
      category: 'Silver Jewellery',
      purity: '925',
      hsnCode: '7113',
      pieceWeightGrams: 48.5,
      quantity: 14,
      totalWeightGrams: 679.0,
      makingType: 'per_gram',
      retailMakingValue: 18,
      wholesaleMakingValue: 8,
      purchaseCostPerGram: 91,
      lowStockThreshold: 4,
      updatedAt: isoDaysAgo(1),
    },
    {
      id: 'stk-2',
      sku: 'SLV-CN-201',
      name: '999 Fine Lakshmi Ganesh Coin 10g',
      category: 'Silver Coins',
      purity: '999',
      hsnCode: '7118',
      pieceWeightGrams: 10.0,
      quantity: 35,
      totalWeightGrams: 350.0,
      makingType: 'flat',
      retailMakingValue: 120,
      wholesaleMakingValue: 45,
      purchaseCostPerGram: 98,
      lowStockThreshold: 10,
      updatedAt: isoDaysAgo(0),
    },
    {
      id: 'stk-3',
      sku: 'SLV-CN-202',
      name: '999 Fine Silver Coin 50g',
      category: 'Silver Coins',
      purity: '999',
      hsnCode: '7118',
      pieceWeightGrams: 50.0,
      quantity: 8,
      totalWeightGrams: 400.0,
      makingType: 'flat',
      retailMakingValue: 250,
      wholesaleMakingValue: 100,
      purchaseCostPerGram: 98,
      lowStockThreshold: 3,
      updatedAt: isoDaysAgo(2),
    },
    {
      id: 'stk-4',
      sku: 'SLV-AR-301',
      name: 'Chandi Puja Thali & Diya Set',
      category: 'Silver Articles',
      purity: '925',
      hsnCode: '7114',
      pieceWeightGrams: 125.0,
      quantity: 5,
      totalWeightGrams: 625.0,
      makingType: 'per_gram',
      retailMakingValue: 22,
      wholesaleMakingValue: 11,
      purchaseCostPerGram: 92,
      lowStockThreshold: 2,
      updatedAt: isoDaysAgo(1),
    },
    {
      id: 'stk-5',
      sku: 'SLV-JW-104',
      name: 'Sterling Mens Kada 925',
      category: 'Silver Jewellery',
      purity: '925',
      hsnCode: '7113',
      pieceWeightGrams: 38.0,
      quantity: 9,
      totalWeightGrams: 342.0,
      makingType: 'per_gram',
      retailMakingValue: 20,
      wholesaleMakingValue: 9,
      purchaseCostPerGram: 91,
      lowStockThreshold: 3,
      updatedAt: isoDaysAgo(0),
    },
    {
      id: 'stk-6',
      sku: 'SLV-GF-401',
      name: 'Silver Velvet Gift Bowl Set',
      category: 'Gift Items',
      purity: '800',
      hsnCode: '7114',
      pieceWeightGrams: 65.0,
      quantity: 2,
      totalWeightGrams: 130.0,
      makingType: 'flat',
      retailMakingValue: 450,
      wholesaleMakingValue: 220,
      purchaseCostPerGram: 80,
      lowStockThreshold: 3,
      updatedAt: isoDaysAgo(2),
    },
  ];

  const customers: Customer[] = [
    {
      id: 'cust-1',
      name: 'Rajeshwari Jewellers (Thok)',
      mobile: '9828144556',
      type: 'wholesale',
      address: 'Bapu Bazar, Jaipur',
      gstin: '08AAHCR9912K1Z2',
      totalSpent: 34260,
      totalBills: 1,
      udharBalance: 9260,
      lastBillDate: isoDaysAgo(0),
      createdAt: isoDaysAgo(10),
    },
    {
      id: 'cust-2',
      name: 'Sunita Sharma',
      mobile: '9414077889',
      type: 'retail',
      address: 'Malviya Nagar, Jaipur',
      totalSpent: 5644,
      totalBills: 1,
      udharBalance: 0,
      lastBillDate: isoDaysAgo(0),
      createdAt: isoDaysAgo(5),
    },
    {
      id: 'cust-3',
      name: 'Anil Agarwal',
      mobile: '9784511223',
      type: 'retail',
      address: 'Vaishali Nagar, Jaipur',
      totalSpent: 13776,
      totalBills: 1,
      udharBalance: 1776,
      lastBillDate: isoDaysAgo(1),
      createdAt: isoDaysAgo(14),
    },
  ];

  const bills: Bill[] = [
    {
      id: 'bill-101',
      invoiceNumber: 'SIL-2601',
      date: isoDaysAgo(0),
      billingMode: 'retail',
      gstMode: 'gst',
      customerId: 'cust-2',
      customerName: 'Sunita Sharma',
      customerMobile: '9414077889',
      customerAddress: 'Malviya Nagar, Jaipur',
      items: [
        {
          id: 'li-1',
          stockItemId: 'stk-1',
          name: 'Jodhpuri Fancy Payal (Pair)',
          category: 'Silver Jewellery',
          purity: '925',
          hsnCode: '7113',
          quantity: 1,
          grossWeight: 49.5,
          lessWeight: 1.0,
          netWeight: 48.5,
          ratePerGram: 95,
          makingType: 'per_gram',
          makingRate: 18,
          makingAmount: 873,
          silverAmount: 4607.5,
          lineTotal: 5480.5,
          costAmount: 4413.5,
        },
      ],
      subtotal: 5480.5,
      discountAmount: 0,
      taxableAmount: 5480.5,
      gstPercent: 3,
      cgstAmount: 82.21,
      sgstAmount: 82.2,
      invoiceTotal: 5645,
      oldSilverWeight: 0,
      oldSilverAmount: 0,
      grandTotal: 5645,
      paidAmount: 5645,
      balanceDue: 0,
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      totalCost: 4413.5,
      estimatedProfit: 1067,
    },
    {
      id: 'bill-102',
      invoiceNumber: 'WHL-2601',
      date: isoDaysAgo(0),
      billingMode: 'wholesale',
      gstMode: 'gst',
      customerId: 'cust-1',
      customerName: 'Rajeshwari Jewellers (Thok)',
      customerMobile: '9828144556',
      customerAddress: 'Bapu Bazar, Jaipur',
      customerGstin: '08AAHCR9912K1Z2',
      items: [
        {
          id: 'li-2',
          stockItemId: 'stk-2',
          name: '999 Fine Lakshmi Ganesh Coin 10g',
          category: 'Silver Coins',
          purity: '999',
          hsnCode: '7118',
          quantity: 30,
          grossWeight: 300,
          lessWeight: 0,
          netWeight: 300,
          ratePerGram: 102,
          makingType: 'flat',
          makingRate: 45,
          makingAmount: 1350,
          silverAmount: 30600,
          lineTotal: 31950,
          costAmount: 29400,
        },
      ],
      subtotal: 31950,
      discountAmount: 0,
      taxableAmount: 31950,
      gstPercent: 3,
      cgstAmount: 479.25,
      sgstAmount: 479.25,
      invoiceTotal: 32909,
      oldSilverWeight: 0,
      oldSilverAmount: 0,
      grandTotal: 32909,
      paidAmount: 25000,
      balanceDue: 7909,
      paymentMethod: 'Bank Transfer',
      paymentStatus: 'Partial',
      totalCost: 29400,
      estimatedProfit: 2550,
    },
    {
      id: 'bill-103',
      invoiceNumber: 'EST-2601',
      date: isoDaysAgo(1),
      billingMode: 'retail',
      gstMode: 'non_gst',
      customerId: 'cust-3',
      customerName: 'Anil Agarwal',
      customerMobile: '9784511223',
      customerAddress: 'Vaishali Nagar, Jaipur',
      items: [
        {
          id: 'li-3',
          stockItemId: 'stk-4',
          name: 'Chandi Puja Thali & Diya Set',
          category: 'Silver Articles',
          purity: '925',
          hsnCode: '7114',
          quantity: 1,
          grossWeight: 125,
          lessWeight: 0,
          netWeight: 125,
          ratePerGram: 94.5,
          makingType: 'per_gram',
          makingRate: 22,
          makingAmount: 2750,
          silverAmount: 11812.5,
          lineTotal: 14562.5,
          costAmount: 11500,
        },
      ],
      subtotal: 14562.5,
      discountAmount: 562.5,
      taxableAmount: 14000,
      gstPercent: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      invoiceTotal: 14000,
      oldSilverWeight: 0,
      oldSilverAmount: 0,
      grandTotal: 14000,
      paidAmount: 12200,
      balanceDue: 1800,
      paymentMethod: 'Cash',
      paymentStatus: 'Partial',
      totalCost: 11500,
      estimatedProfit: 2500,
    },
  ];

  return {
    shopProfile,
    rates,
    stock,
    bills,
    customers,
    language: 'en',
  };
}

export function loadStore(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const fallback = createInitialSeedState();
    return {
      shopProfile: { ...fallback.shopProfile, ...(parsed.shopProfile || {}) },
      rates: { ...fallback.rates, ...(parsed.rates || {}) },
      stock: Array.isArray(parsed.stock) ? parsed.stock : fallback.stock,
      bills: Array.isArray(parsed.bills) ? parsed.bills : fallback.bills,
      customers: Array.isArray(parsed.customers) ? parsed.customers : fallback.customers,
      language: parsed.language === 'hi' ? 'hi' : 'en',
    };
  } catch {
    return createInitialSeedState();
  }
}

export function saveStore(state: StoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save store to localStorage:', err);
  }
}

export function nextInvoiceNumber(
  bills: Bill[],
  billingMode: 'retail' | 'wholesale',
  gstMode: 'gst' | 'non_gst'
): string {
  const prefix =
    gstMode === 'non_gst'
      ? 'EST'
      : billingMode === 'wholesale'
        ? 'WHL'
        : 'SIL';
  const count = bills.filter((b) => b.invoiceNumber.startsWith(prefix)).length + 1;
  return `${prefix}-26${String(count).padStart(2, '0')}`;
}
