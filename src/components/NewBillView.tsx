import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Search, Package, UserCheck, ChevronDown, ChevronUp } from 'lucide-react';
import type {
  Bill,
  BillLineItem,
  BillingMode,
  Customer,
  GstMode,
  Language,
  MakingType,
  PaymentMethod,
  ProductCategory,
  PurityGrade,
  ShopProfile,
  SilverRates,
  StockItem,
} from '../types';
import {
  PRODUCT_CATEGORIES,
  PURITY_GRADES,
  calculateBillTotals,
  calculateLineItem,
  formatINR,
  getDefaultHsn,
  getEstimatedCostPerGram,
  getRateForPurity,
  round2,
} from '../utils/calculations';
import { nextInvoiceNumber } from '../utils/storage';

interface NewBillViewProps {
  rates: SilverRates;
  shop: ShopProfile;
  stock: StockItem[];
  customers: Customer[];
  existingBills: Bill[];
  language: Language;
  preselectedCustomer?: Customer | null;
  onClearPreselectedCustomer?: () => void;
  onCreateBill: (bill: Bill) => void;
}

export const NewBillView: React.FC<NewBillViewProps> = ({
  rates,
  shop,
  stock,
  customers,
  existingBills,
  language,
  preselectedCustomer,
  onClearPreselectedCustomer,
  onCreateBill,
}) => {
  const [billingMode, setBillingMode] = useState<BillingMode>(
    preselectedCustomer?.type || 'retail'
  );
  const [gstMode, setGstMode] = useState<GstMode>('gst');

  // Customer state
  const [customerName, setCustomerName] = useState(preselectedCustomer?.name || '');
  const [customerMobile, setCustomerMobile] = useState(preselectedCustomer?.mobile || '');
  const [customerAddress, setCustomerAddress] = useState(preselectedCustomer?.address || '');
  const [customerGstin, setCustomerGstin] = useState(preselectedCustomer?.gstin || '');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(
    preselectedCustomer?.id
  );
  const [showCustomerMatches, setShowCustomerMatches] = useState(false);

  // Stock picker drawer/panel
  const [showStockPicker, setShowStockPicker] = useState(false);
  const [stockSearch, setStockSearch] = useState('');
  const [stockCatFilter, setStockCatFilter] = useState<'All' | ProductCategory>('All');

  // Current Item Builder state
  const [selectedStockId, setSelectedStockId] = useState<string | undefined>(undefined);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Silver Jewellery');
  const [purity, setPurity] = useState<PurityGrade>('925');
  const [quantity, setQuantity] = useState('1');
  const [grossWeight, setGrossWeight] = useState('');
  const [lessWeight, setLessWeight] = useState('0');
  const [ratePerGram, setRatePerGram] = useState(String(getRateForPurity(rates, '925')));
  const [makingType, setMakingType] = useState<MakingType>('per_gram');
  const [makingRate, setMakingRate] = useState('18');
  const [customCostPerGram, setCustomCostPerGram] = useState<number | null>(null);

  // Cart items
  const [items, setItems] = useState<BillLineItem[]>([]);

  // Adjustments & payment
  const [showExtras, setShowExtras] = useState(false);
  const [discountAmount, setDiscountAmount] = useState('');
  const [oldSilverWeight, setOldSilverWeight] = useState('');
  const [oldSilverAmount, setOldSilverAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [paidAmountInput, setPaidAmountInput] = useState<string>('');
  const [paidManuallyEdited, setPaidManuallyEdited] = useState(false);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const handleBillingModeSwitch = (mode: BillingMode) => {
    setBillingMode(mode);
    if (selectedStockId) {
      const stk = stock.find((s) => s.id === selectedStockId);
      if (stk) {
        setMakingRate(
          String(mode === 'wholesale' ? stk.wholesaleMakingValue : stk.retailMakingValue)
        );
      }
    } else if (!itemName) {
      setMakingRate(mode === 'wholesale' ? '8' : '18');
    }
  };

  const handlePurityChange = (nextPurity: PurityGrade) => {
    setPurity(nextPurity);
    setRatePerGram(String(getRateForPurity(rates, nextPurity)));
  };

  const handlePickStockItem = (stk: StockItem) => {
    setSelectedStockId(stk.id);
    setItemName(stk.name);
    setCategory(stk.category);
    setPurity(stk.purity);
    setQuantity('1');
    setGrossWeight(String(stk.pieceWeightGrams));
    setLessWeight('0');
    setRatePerGram(String(getRateForPurity(rates, stk.purity)));
    setMakingType(stk.makingType);
    setMakingRate(
      String(billingMode === 'wholesale' ? stk.wholesaleMakingValue : stk.retailMakingValue)
    );
    setCustomCostPerGram(stk.purchaseCostPerGram);
    setShowStockPicker(false);
    setFormError('');
  };

  const handleQuantityChangeInBuilder = (nextQtyStr: string) => {
    setQuantity(nextQtyStr);
    if (selectedStockId) {
      const stk = stock.find((s) => s.id === selectedStockId);
      const q = Math.max(1, parseInt(nextQtyStr, 10) || 1);
      if (stk) {
        setGrossWeight(String(round2(stk.pieceWeightGrams * q)));
      }
    }
  };

  const liveLinePreview = useMemo(() => {
    const gross = parseFloat(grossWeight) || 0;
    const less = parseFloat(lessWeight) || 0;
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const rate = parseFloat(ratePerGram) || 0;
    const mRate = parseFloat(makingRate) || 0;
    const costPg = customCostPerGram ?? getEstimatedCostPerGram(rates, purity);
    return calculateLineItem({
      id: 'preview',
      stockItemId: selectedStockId,
      name: itemName || 'Item',
      category,
      purity,
      quantity: qty,
      grossWeight: gross,
      lessWeight: less,
      ratePerGram: rate,
      makingType,
      makingRate: mRate,
      costPerGram: costPg,
    });
  }, [
    grossWeight,
    lessWeight,
    quantity,
    ratePerGram,
    makingType,
    makingRate,
    customCostPerGram,
    rates,
    purity,
    selectedStockId,
    itemName,
    category,
  ]);

  const handleAddItem = () => {
    const gross = parseFloat(grossWeight);
    if (!itemName.trim()) {
      setFormError(language === 'hi' ? 'कृपया आइटम का नाम लिखें।' : 'Please enter an item name.');
      return;
    }
    if (!Number.isFinite(gross) || gross <= 0) {
      setFormError(
        language === 'hi' ? 'कृपया सही वजन (ग्राम में) डालें।' : 'Please enter valid weight in grams.'
      );
      return;
    }
    const lineItem: BillLineItem = {
      ...liveLinePreview,
      id: `li-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      hsnCode: getDefaultHsn(category),
    };
    setItems((prev) => [...prev, lineItem]);
    setSelectedStockId(undefined);
    setItemName('');
    setQuantity('1');
    setGrossWeight('');
    setLessWeight('0');
    setCustomCostPerGram(null);
    setFormError('');
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const totals = useMemo(() => {
    return calculateBillTotals({
      items,
      discountAmount: parseFloat(discountAmount) || 0,
      gstMode,
      gstPercent: shop.defaultGstPercent,
      oldSilverAmount: parseFloat(oldSilverAmount) || 0,
    });
  }, [items, discountAmount, gstMode, shop.defaultGstPercent, oldSilverAmount]);

  const effectivePaid = paidManuallyEdited
    ? Math.min(totals.grandTotal, Math.max(0, Math.round(parseFloat(paidAmountInput) || 0)))
    : paymentMethod === 'Credit (Udhar)'
      ? 0
      : totals.grandTotal;

  const balanceDue = Math.max(0, totals.grandTotal - effectivePaid);

  const matchingCustomers = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    const m = customerMobile.trim();
    if (!q && !m) return customers.slice(0, 5);
    return customers
      .filter(
        (c) =>
          (q && c.name.toLowerCase().includes(q)) ||
          (m && c.mobile.includes(m))
      )
      .slice(0, 5);
  }, [customers, customerName, customerMobile]);

  const filteredStock = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return stock.filter((s) => {
      const catOk = stockCatFilter === 'All' || s.category === stockCatFilter;
      const queryOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.sku.toLowerCase().includes(q) ||
        s.purity.includes(q);
      return catOk && queryOk;
    });
  }, [stock, stockSearch, stockCatFilter]);

  const handleSelectCustomer = (c: Customer) => {
    setSelectedCustomerId(c.id);
    setCustomerName(c.name);
    setCustomerMobile(c.mobile);
    setCustomerAddress(c.address || '');
    setCustomerGstin(c.gstin || '');
    setBillingMode(c.type);
    setShowCustomerMatches(false);
    if (onClearPreselectedCustomer) onClearPreselectedCustomer();
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setFormError(
        language === 'hi'
          ? 'बिल बनाने के लिए कम से कम एक आइटम जोड़ें।'
          : 'Add at least one item to save the bill.'
      );
      return;
    }

    const cleanMobile = customerMobile.replace(/\D/g, '').slice(-10);
    const paymentStatus =
      balanceDue <= 0 ? 'Paid' : effectivePaid > 0 ? 'Partial' : 'Udhar';

    const newBill: Bill = {
      id: `bill-${Date.now()}`,
      invoiceNumber: nextInvoiceNumber(existingBills, billingMode, gstMode),
      date: new Date().toISOString(),
      billingMode,
      gstMode,
      customerId: selectedCustomerId,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerMobile: cleanMobile,
      customerAddress: customerAddress.trim() || undefined,
      customerGstin: customerGstin.trim().toUpperCase() || undefined,
      items,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      taxableAmount: totals.taxableAmount,
      gstPercent: totals.gstPercent,
      cgstAmount: totals.cgstAmount,
      sgstAmount: totals.sgstAmount,
      invoiceTotal: totals.invoiceTotal,
      oldSilverWeight: parseFloat(oldSilverWeight) || 0,
      oldSilverAmount: parseFloat(oldSilverAmount) || 0,
      grandTotal: totals.grandTotal,
      paidAmount: effectivePaid,
      balanceDue,
      paymentMethod,
      paymentStatus,
      totalCost: totals.totalCost,
      estimatedProfit: totals.estimatedProfit,
      notes: notes.trim() || undefined,
    };

    onCreateBill(newBill);

    // Reset form for next bill
    setItems([]);
    setCustomerName('');
    setCustomerMobile('');
    setCustomerAddress('');
    setCustomerGstin('');
    setSelectedCustomerId(undefined);
    setDiscountAmount('');
    setOldSilverWeight('');
    setOldSilverAmount('');
    setPaidAmountInput('');
    setPaidManuallyEdited(false);
    setNotes('');
    setFormError('');
  };

  return (
    <div className="space-y-4">
      {/* Top Mode Controls: Retail/Wholesale & GST/Non-GST */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => handleBillingModeSwitch('retail')}
            className={`flex-1 sm:flex-none min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              billingMode === 'retail'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {language === 'hi' ? 'Retail (ग्राहक)' : 'Retail Bill'}
          </button>
          <button
            type="button"
            onClick={() => handleBillingModeSwitch('wholesale')}
            className={`flex-1 sm:flex-none min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              billingMode === 'wholesale'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {language === 'hi' ? 'Wholesale (थोक)' : 'Wholesale Bill'}
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setGstMode('gst')}
            className={`flex-1 sm:flex-none min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              gstMode === 'gst'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {language === 'hi' ? `GST बिल (${shop.defaultGstPercent}%)` : `GST (${shop.defaultGstPercent}%)`}
          </button>
          <button
            type="button"
            onClick={() => setGstMode('non_gst')}
            className={`flex-1 sm:flex-none min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              gstMode === 'non_gst'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {language === 'hi' ? 'बिना GST' : 'Without GST'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Desktop / Stacked Mobile Workspace */}
      <form onSubmit={handleSaveBill} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Item Entry & Bill Items */}
        <div className="lg:col-span-7 space-y-4">
          {/* Item Builder Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {language === 'hi' ? 'चाँदी का आइटम जोड़ें' : 'Add Silver Item'}
                </h2>
                <p className="text-xs text-slate-500">
                  999: <span className="font-mono tabular-nums">₹{rates.rate999PerGram}/g</span>
                  <span aria-hidden="true"> · </span>
                  925: <span className="font-mono tabular-nums">₹{rates.rate925PerGram}/g</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStockPicker(!showStockPicker)}
                className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Package className="w-4 h-4" />
                <span>{language === 'hi' ? 'स्टॉक से चुनें' : 'Pick from Stock'}</span>
              </button>
            </div>

            {/* Inline Stock Picker */}
            {showStockPicker && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={stockSearch}
                    onChange={(e) => setStockSearch(e.target.value)}
                    placeholder={language === 'hi' ? 'आइटम खोजें...' : 'Search stock by name or SKU...'}
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setStockCatFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        stockCatFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-200 bg-white rounded-xl border border-slate-200">
                  {filteredStock.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500 text-center">No matching stock items</p>
                  ) : (
                    filteredStock.map((stk) => (
                      <button
                        key={stk.id}
                        type="button"
                        onClick={() => handlePickStockItem(stk)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{stk.name}</p>
                          <p className="text-xs text-slate-500">
                            {stk.category} · {stk.purity} · {stk.pieceWeightGrams}g/pc
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                            {stk.quantity} pcs
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                            {stk.totalWeightGrams.toFixed(1)} g
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Item Form Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <label className="sm:col-span-7 block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'आइटम का नाम' : 'Item Name'}
                </span>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => {
                    setItemName(e.target.value);
                    if (selectedStockId) setSelectedStockId(undefined);
                  }}
                  placeholder="e.g., Fancy Payal, 10g Silver Coin"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>

              <label className="sm:col-span-5 block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'श्रेणी' : 'Category'}
                </span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Purity Selector */}
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                {language === 'hi' ? 'शुद्धता (Purity)' : 'Purity Grade'}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {PURITY_GRADES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePurityChange(p)}
                    className={`min-h-[42px] rounded-xl font-mono text-xs sm:text-sm font-semibold transition-colors ${
                      purity === p
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Weights & Rate Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Qty (Pcs)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => handleQuantityChangeInBuilder(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'कुल वजन (g)' : 'Gross Wt (g)'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={grossWeight}
                  onChange={(e) => setGrossWeight(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'कटौती (g)' : 'Less Wt (g)'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={lessWeight}
                  onChange={(e) => setLessWeight(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'रेट (₹/g)' : 'Rate (₹/g)'}
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={ratePerGram}
                  onChange={(e) => setRatePerGram(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>
            </div>

            {/* Making Charge Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'मेकिंग टाइप' : 'Making Charge Type'}
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                  {(
                    [
                      { id: 'per_gram', label: '₹/gram' },
                      { id: 'flat', label: 'Flat ₹' },
                      { id: 'percent', label: '%' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMakingType(m.id)}
                      className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                        makingType === m.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="sm:col-span-3 block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {makingType === 'per_gram'
                    ? '₹ / g'
                    : makingType === 'flat'
                      ? '₹ / pc'
                      : 'Making %'}
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={makingRate}
                  onChange={(e) => setMakingRate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>

              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="w-full h-11 px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{language === 'hi' ? 'जोड़ें' : 'Add Item'}</span>
                </button>
              </div>
            </div>

            {/* Live Calculation Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Net Wt:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {liveLinePreview.netWeight.toFixed(2)} g
                </strong>
                <span aria-hidden="true"> · </span>
                Silver:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatINR(liveLinePreview.silverAmount, true)}
                </strong>
                <span aria-hidden="true"> · </span>
                Making:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatINR(liveLinePreview.makingAmount, true)}
                </strong>
              </span>
              <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                Line Total: {formatINR(liveLinePreview.lineTotal, true)}
              </span>
            </div>

            {formError && (
              <p className="text-xs font-medium text-rose-600 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
                {formError}
              </p>
            )}
          </div>

          {/* Bill Line Items List */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {language === 'hi' ? 'बिल आइटम्स' : 'Bill Items'} ({items.length})
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                Total Net Wt:{' '}
                {items.reduce((acc, i) => acc + i.netWeight, 0).toFixed(2)} g
              </span>
            </div>

            {items.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {language === 'hi'
                  ? 'ऊपर से कोई आइटम जोड़ें या स्टॉक से चुनें।'
                  : 'No items added yet. Pick from Stock or enter weight above.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                        {item.purity} · {item.quantity} pc · {item.netWeight.toFixed(2)}g × ₹
                        {item.ratePerGram}/g + Making {formatINR(item.makingAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                        {formatINR(item.lineTotal, true)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Customer, Adjustments, Totals & Save */}
        <div className="lg:col-span-5 space-y-4">
          {/* Customer Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5 relative">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {language === 'hi' ? 'ग्राहक विवरण' : 'Customer Details'}
              </h2>
              {selectedCustomerId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId(undefined);
                    setCustomerName('');
                    setCustomerMobile('');
                    setCustomerAddress('');
                    setCustomerGstin('');
                  }}
                  className="text-xs font-medium text-teal-700 hover:underline flex items-center gap-1"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Saved · Clear</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'ग्राहक का नाम' : 'Customer Name'}
                </span>
                <input
                  type="text"
                  value={customerName}
                  onFocus={() => setShowCustomerMatches(true)}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setSelectedCustomerId(undefined);
                    setShowCustomerMatches(true);
                  }}
                  placeholder="Walk-in Customer"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  {language === 'hi' ? 'मोबाइल नंबर (WhatsApp)' : 'Mobile Number'}
                </span>
                <input
                  type="tel"
                  maxLength={13}
                  value={customerMobile}
                  onFocus={() => setShowCustomerMatches(true)}
                  onChange={(e) => {
                    setCustomerMobile(e.target.value);
                    setShowCustomerMatches(true);
                  }}
                  placeholder="98XXXXXXXX"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                />
              </label>
            </div>

            {showCustomerMatches && matchingCustomers.length > 0 && !selectedCustomerId && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 divide-y divide-slate-200/80 overflow-hidden">
                <div className="px-3 py-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>Saved Customers</span>
                  <button
                    type="button"
                    onClick={() => setShowCustomerMatches(false)}
                    className="text-slate-600 hover:text-slate-900"
                  >
                    Hide
                  </button>
                </div>
                {matchingCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCustomer(c)}
                    className="w-full text-left px-3 py-2 hover:bg-white flex items-center justify-between text-xs transition-colors"
                  >
                    <span className="font-semibold text-slate-900">
                      {c.name} · <span className="font-mono text-slate-500">{c.mobile}</span>
                    </span>
                    <span className="text-slate-500 capitalize">{c.type}</span>
                  </button>
                ))}
              </div>
            )}

            {billingMode === 'wholesale' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Party GSTIN (Optional)
                  </span>
                  <input
                    type="text"
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                    placeholder="08XXXXX..."
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    City / Address
                  </span>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Market / City"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Summary & Payment Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <button
              type="button"
              onClick={() => setShowExtras(!showExtras)}
              className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 py-1"
            >
              <span>
                {language === 'hi'
                  ? 'डिस्काउंट या पुरानी चाँदी (Old Silver) जोड़ें'
                  : 'Discount, Old Silver Exchange & Notes'}
              </span>
              {showExtras ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showExtras && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Discount (₹)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    placeholder="0"
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-200 bg-white font-mono text-sm"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Old Silver (g)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={oldSilverWeight}
                    onChange={(e) => {
                      setOldSilverWeight(e.target.value);
                      const w = parseFloat(e.target.value) || 0;
                      if (w > 0) {
                        setOldSilverAmount(String(Math.round(w * rates.purchaseCost999PerGram * 0.9)));
                      } else {
                        setOldSilverAmount('');
                      }
                    }}
                    placeholder="0.0"
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-200 bg-white font-mono text-sm"
                  />
                </label>
                <label className="block col-span-2 sm:col-span-1">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Old Value (₹)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={oldSilverAmount}
                    onChange={(e) => setOldSilverAmount(e.target.value)}
                    placeholder="0"
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-200 bg-white font-mono text-sm"
                  />
                </label>
                <label className="block col-span-2 sm:col-span-3">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Note (Optional)
                  </span>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Delivery / hallmark note..."
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                </label>
              </div>
            )}

            {/* Totals Breakdown */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(totals.subtotal, true)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-teal-700">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-{formatINR(totals.discountAmount, true)}</span>
                </div>
              )}
              {gstMode === 'gst' && (
                <div className="flex justify-between text-slate-600">
                  <span>GST ({totals.gstPercent}% CGST+SGST)</span>
                  <span className="font-mono tabular-nums">
                    {formatINR(totals.cgstAmount + totals.sgstAmount, true)}
                  </span>
                </div>
              )}
              {Number(oldSilverAmount) > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Old Silver Less</span>
                  <span className="font-mono tabular-nums">
                    -{formatINR(Number(oldSilverAmount), true)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2.5 border-t border-slate-200">
                <span className="text-base font-bold text-slate-900">
                  {language === 'hi' ? 'कुल देय राशि' : 'Net Payable'}
                </span>
                <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                  {formatINR(totals.grandTotal)}
                </span>
              </div>
            </div>

            {/* Payment Method & Paid Amount */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  {language === 'hi' ? 'भुगतान का तरीका' : 'Payment Method'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit (Udhar)'] as PaymentMethod[]
                  ).map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(pm);
                        setPaidManuallyEdited(false);
                      }}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                        paymentMethod === pm
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {pm}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    {language === 'hi' ? 'जमा राशि (₹)' : 'Paid Amount (₹)'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    max={totals.grandTotal}
                    value={paidManuallyEdited ? paidAmountInput : String(effectivePaid)}
                    onChange={(e) => {
                      setPaidManuallyEdited(true);
                      setPaidAmountInput(e.target.value);
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                  />
                </label>

                <div className="h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Udhar</span>
                  <span
                    className={`font-mono tabular-nums text-sm font-bold ${
                      balanceDue > 0 ? 'text-amber-700' : 'text-teal-700'
                    }`}
                  >
                    {formatINR(balanceDue)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-13 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 active:scale-[0.99] transition-all shadow-lg shadow-slate-900/10"
            >
              {language === 'hi'
                ? 'बिल सेव करें और PDF / WhatsApp खोलें'
                : 'Save Bill & Open PDF / WhatsApp'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
