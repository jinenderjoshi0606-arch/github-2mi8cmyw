import type {
  BillLineItem,
  MakingType,
  ProductCategory,
  PurityGrade,
  SilverRates,
} from '../types';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Silver Jewellery',
  'Silver Coins',
  'Silver Articles',
  'Gift Items',
];

export const PURITY_GRADES: PurityGrade[] = ['999', '925', '800', '750'];

export function getDefaultHsn(category: ProductCategory): string {
  switch (category) {
    case 'Silver Jewellery':
      return '7113';
    case 'Silver Coins':
      return '7118';
    case 'Silver Articles':
    case 'Gift Items':
      return '7114';
  }
}

export function getRateForPurity(rates: SilverRates, purity: PurityGrade): number {
  switch (purity) {
    case '999':
      return rates.rate999PerGram;
    case '925':
      return rates.rate925PerGram;
    case '800':
      return rates.rate800PerGram;
    case '750':
      return rates.rate750PerGram;
  }
}

export function getEstimatedCostPerGram(rates: SilverRates, purity: PurityGrade): number {
  const purityFactor = Number(purity) / 1000;
  return round2(rates.purchaseCost999PerGram * purityFactor);
}

export function round2(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function roundCurrency(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val);
}

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatWeight(grams: number): string {
  const safe = Number.isFinite(grams) ? grams : 0;
  return `${safe.toFixed(2)} g`;
}

export function calculateLineItem(params: {
  id: string;
  stockItemId?: string;
  name: string;
  category: ProductCategory;
  purity: PurityGrade;
  hsnCode?: string;
  quantity: number;
  grossWeight: number;
  lessWeight: number;
  ratePerGram: number;
  makingType: MakingType;
  makingRate: number;
  costPerGram: number;
}): BillLineItem {
  const qty = Math.max(1, Math.round(params.quantity || 1));
  const gross = Math.max(0, round2(params.grossWeight || 0));
  const less = Math.min(gross, Math.max(0, round2(params.lessWeight || 0)));
  const netWeight = round2(Math.max(0, gross - less));
  const ratePerGram = Math.max(0, round2(params.ratePerGram || 0));
  const silverAmount = round2(netWeight * ratePerGram);

  let makingAmount = 0;
  const mRate = Math.max(0, round2(params.makingRate || 0));
  if (params.makingType === 'per_gram') {
    makingAmount = round2(netWeight * mRate);
  } else if (params.makingType === 'flat') {
    makingAmount = round2(mRate * qty);
  } else if (params.makingType === 'percent') {
    makingAmount = round2((silverAmount * mRate) / 100);
  }

  const lineTotal = round2(silverAmount + makingAmount);
  const costAmount = round2(netWeight * Math.max(0, params.costPerGram || 0));

  return {
    id: params.id,
    stockItemId: params.stockItemId,
    name: params.name.trim() || 'Silver Item',
    category: params.category,
    purity: params.purity,
    hsnCode: params.hsnCode || getDefaultHsn(params.category),
    quantity: qty,
    grossWeight: gross,
    lessWeight: less,
    netWeight,
    ratePerGram,
    makingType: params.makingType,
    makingRate: mRate,
    makingAmount,
    silverAmount,
    lineTotal,
    costAmount,
  };
}

export function calculateBillTotals(params: {
  items: BillLineItem[];
  discountAmount: number;
  gstMode: 'gst' | 'non_gst';
  gstPercent: number;
  oldSilverAmount: number;
}) {
  const subtotal = round2(params.items.reduce((acc, item) => acc + item.lineTotal, 0));
  const discount = Math.min(subtotal, Math.max(0, round2(params.discountAmount || 0)));
  const taxableAmount = round2(Math.max(0, subtotal - discount));

  const effectiveGstPercent = params.gstMode === 'gst' ? Math.max(0, params.gstPercent) : 0;
  const totalGst = round2((taxableAmount * effectiveGstPercent) / 100);
  const cgstAmount = round2(totalGst / 2);
  const sgstAmount = round2(totalGst - cgstAmount);
  const invoiceTotal = roundCurrency(taxableAmount + totalGst);

  const oldSilver = Math.max(0, round2(params.oldSilverAmount || 0));
  const grandTotal = Math.max(0, roundCurrency(invoiceTotal - oldSilver));

  const totalCost = round2(params.items.reduce((acc, item) => acc + item.costAmount, 0));
  const estimatedProfit = round2(taxableAmount - totalCost);

  return {
    subtotal,
    discountAmount: discount,
    taxableAmount,
    gstPercent: effectiveGstPercent,
    cgstAmount,
    sgstAmount,
    invoiceTotal,
    grandTotal,
    totalCost,
    estimatedProfit,
  };
}
