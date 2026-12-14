import React, { useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2, X, AlertTriangle, ArrowUpCircle } from 'lucide-react';
import type {
  Language,
  MakingType,
  ProductCategory,
  PurityGrade,
  SilverRates,
  StockItem,
} from '../types';
import {
  PRODUCT_CATEGORIES,
  PURITY_GRADES,
  formatINR,
  getDefaultHsn,
  getRateForPurity,
  round2,
} from '../utils/calculations';

interface StockViewProps {
  stock: StockItem[];
  rates: SilverRates;
  language: Language;
  onSaveItem: (item: StockItem) => void;
  onDeleteItem: (id: string) => void;
  onQuickRestock: (id: string, addQty: number, addWeight: number) => void;
}

export const StockView: React.FC<StockViewProps> = ({
  stock,
  rates,
  language,
  onSaveItem,
  onDeleteItem,
  onQuickRestock,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | ProductCategory>('All');
  const [showLowOnly, setShowLowOnly] = useState(false);

  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);

  const [restockTarget, setRestockTarget] = useState<StockItem | null>(null);
  const [restockQty, setRestockQty] = useState('5');

  // Form states
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Silver Jewellery');
  const [purity, setPurity] = useState<PurityGrade>('925');
  const [pieceWeight, setPieceWeight] = useState('');
  const [quantity, setQuantity] = useState('');
  const [makingType, setMakingType] = useState<MakingType>('per_gram');
  const [retailMaking, setRetailMaking] = useState('18');
  const [wholesaleMaking, setWholesaleMaking] = useState('8');
  const [purchaseCost, setPurchaseCost] = useState(String(rates.purchaseCost999PerGram));
  const [lowThreshold, setLowThreshold] = useState('3');

  const openNewForm = () => {
    setEditingItem(null);
    setName('');
    setSku(`SLV-${Math.floor(100 + Math.random() * 900)}`);
    setCategory('Silver Jewellery');
    setPurity('925');
    setPieceWeight('');
    setQuantity('1');
    setMakingType('per_gram');
    setRetailMaking('18');
    setWholesaleMaking('8');
    setPurchaseCost(String(round2(rates.purchaseCost999PerGram * 0.93)));
    setLowThreshold('3');
    setShowFormModal(true);
  };

  const openEditForm = (item: StockItem) => {
    setEditingItem(item);
    setName(item.name);
    setSku(item.sku);
    setCategory(item.category);
    setPurity(item.purity);
    setPieceWeight(String(item.pieceWeightGrams));
    setQuantity(String(item.quantity));
    setMakingType(item.makingType);
    setRetailMaking(String(item.retailMakingValue));
    setWholesaleMaking(String(item.wholesaleMakingValue));
    setPurchaseCost(String(item.purchaseCostPerGram));
    setLowThreshold(String(item.lowStockThreshold));
    setShowFormModal(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(0, parseInt(quantity, 10) || 0);
    const wt = Math.max(0.1, parseFloat(pieceWeight) || 10);
    const saved: StockItem = {
      id: editingItem ? editingItem.id : `stk-${Date.now()}`,
      sku: sku.trim() || `SLV-${Date.now().toString().slice(-4)}`,
      name: name.trim() || 'Silver Item',
      category,
      purity,
      hsnCode: getDefaultHsn(category),
      pieceWeightGrams: round2(wt),
      quantity: qty,
      totalWeightGrams: round2(qty * wt),
      makingType,
      retailMakingValue: Math.max(0, parseFloat(retailMaking) || 0),
      wholesaleMakingValue: Math.max(0, parseFloat(wholesaleMaking) || 0),
      purchaseCostPerGram: Math.max(1, parseFloat(purchaseCost) || 85),
      lowStockThreshold: Math.max(1, parseInt(lowThreshold, 10) || 2),
      updatedAt: new Date().toISOString(),
    };
    onSaveItem(saved);
    setShowFormModal(false);
  };

  const summary = useMemo(() => {
    const totalWeight = stock.reduce((s, item) => s + item.totalWeightGrams, 0);
    const totalPieces = stock.reduce((s, item) => s + item.quantity, 0);
    const estimatedValue = stock.reduce(
      (s, item) => s + item.totalWeightGrams * getRateForPurity(rates, item.purity),
      0
    );
    const lowStockCount = stock.filter((item) => item.quantity <= item.lowStockThreshold).length;
    return { totalWeight, totalPieces, estimatedValue, lowStockCount };
  }, [stock, rates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stock.filter((item) => {
      if (catFilter !== 'All' && item.category !== catFilter) return false;
      if (showLowOnly && item.quantity > item.lowStockThreshold) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          item.purity.includes(q)
        );
      }
      return true;
    });
  }, [stock, search, catFilter, showLowOnly]);

  const handleConfirmRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockTarget) return;
    const q = Math.max(1, parseInt(restockQty, 10) || 1);
    onQuickRestock(restockTarget.id, q, round2(q * restockTarget.pieceWeightGrams));
    setRestockTarget(null);
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'कुल चाँदी स्टॉक' : 'Total Silver Weight'}
          </p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
            {summary.totalWeight.toFixed(1)} g
          </p>
          <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
            {(summary.totalWeight / 1000).toFixed(3)} kg
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'स्टॉक मूल्य (आज के रेट से)' : 'Stock Value (At Today Rate)'}
          </p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
            {formatINR(summary.estimatedValue)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {summary.totalPieces} pcs across {stock.length} SKUs
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'कम स्टॉक अलर्ट' : 'Low Stock Alerts'}
          </p>
          <p
            className={`text-xl font-extrabold font-mono tabular-nums mt-1 ${
              summary.lowStockCount > 0 ? 'text-amber-700' : 'text-teal-700'
            }`}
          >
            {summary.lowStockCount}
          </p>
          <button
            type="button"
            onClick={() => setShowLowOnly(!showLowOnly)}
            className="text-xs font-semibold text-slate-700 hover:underline mt-0.5"
          >
            {showLowOnly ? 'Show All Items' : 'Filter Low Stock'}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-center">
          <button
            type="button"
            onClick={openNewForm}
            className="w-full h-12 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'hi' ? 'नया स्टॉक जोड़ें' : 'Add Stock Item'}</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              language === 'hi' ? 'नाम, SKU या शुद्धता से खोजें...' : 'Search stock by name, SKU, or purity...'
            }
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                catFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Stock List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No stock items match your filter.
            </div>
          ) : (
            filtered.map((item) => {
              const isLow = item.quantity <= item.lowStockThreshold;
              return (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-slate-900">{item.name}</p>
                      {isLow && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Low Stock
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      <span className="font-mono">{item.sku}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono font-semibold text-slate-700">{item.purity}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{item.pieceWeightGrams}g/pc</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                      Retail Making: {item.makingType === 'flat' ? `₹${item.retailMakingValue}/pc` : item.makingType === 'percent' ? `${item.retailMakingValue}%` : `₹${item.retailMakingValue}/g`}
                      <span aria-hidden="true"> · </span>
                      Wholesale: {item.makingType === 'flat' ? `₹${item.wholesaleMakingValue}/pc` : item.makingType === 'percent' ? `${item.wholesaleMakingValue}%` : `₹${item.wholesaleMakingValue}/g`}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-left sm:text-right">
                      <p
                        className={`font-mono tabular-nums text-base font-extrabold ${
                          isLow ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {item.quantity} pcs
                      </p>
                      <p className="font-mono tabular-nums text-xs text-slate-500">
                        {item.totalWeightGrams.toFixed(1)} g
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRestockTarget(item);
                          setRestockQty('5');
                        }}
                        title="Add Stock"
                        className="min-h-[40px] px-3 rounded-xl bg-teal-50 text-teal-800 hover:bg-teal-100 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <ArrowUpCircle className="w-4 h-4" />
                        <span>+ Stock</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        aria-label={`Edit ${item.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add / Edit Stock Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl">
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h3 className="text-base font-bold text-slate-900">
                {editingItem ? 'Edit Stock Item' : 'Add New Silver Stock'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-2 block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Item Name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., 925 Designer Payal"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">SKU Code</span>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Purity</span>
                  <select
                    value={purity}
                    onChange={(e) => setPurity(e.target.value as PurityGrade)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  >
                    {PURITY_GRADES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Wt / Piece (g)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    required
                    value={pieceWeight}
                    onChange={(e) => setPieceWeight(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Qty (Pcs)</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Low Alert</span>
                  <input
                    type="number"
                    min="1"
                    value={lowThreshold}
                    onChange={(e) => setLowThreshold(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Making Type</span>
                  <select
                    value={makingType}
                    onChange={(e) => setMakingType(e.target.value as MakingType)}
                    className="w-full h-11 px-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium"
                  >
                    <option value="per_gram">₹ / gram</option>
                    <option value="flat">Flat ₹ / pc</option>
                    <option value="percent">% of Silver</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Retail Making</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={retailMaking}
                    onChange={(e) => setRetailMaking(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Wholesale</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={wholesaleMaking}
                    onChange={(e) => setWholesaleMaking(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  Purchase Cost (₹ / gram, for Profit Report)
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={purchaseCost}
                  onChange={(e) => setPurchaseCost(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                />
              </label>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="flex-1 h-12 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-12 rounded-xl bg-slate-900 text-white text-sm font-semibold"
                >
                  {editingItem ? 'Update Item' : 'Save Stock Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Restock Modal */}
      {restockTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add Stock: {restockTarget.name}</h3>
            <form onSubmit={handleConfirmRestock} className="space-y-4">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  Quantity to Add (pieces · {restockTarget.pieceWeightGrams}g each)
                </span>
                <input
                  type="number"
                  min="1"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-base font-bold"
                />
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRestockTarget(null)}
                  className="flex-1 h-11 rounded-xl border border-slate-200 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-slate-900 text-white text-sm font-semibold"
                >
                  Add +{restockQty || 0} pcs
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
