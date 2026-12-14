import React, { useState } from 'react';
import { X, TrendingUp } from 'lucide-react';
import type { Language, SilverRates } from '../types';
import { round2 } from '../utils/calculations';

interface RateModalProps {
  rates: SilverRates;
  language: Language;
  onClose: () => void;
  onSave: (updated: SilverRates) => void;
}

export const RateModal: React.FC<RateModalProps> = ({
  rates,
  language,
  onClose,
  onSave,
}) => {
  const [rate999, setRate999] = useState(String(rates.rate999PerGram));
  const [rate925, setRate925] = useState(String(rates.rate925PerGram));
  const [rate800, setRate800] = useState(String(rates.rate800PerGram));
  const [rate750, setRate750] = useState(String(rates.rate750PerGram));
  const [cost999, setCost999] = useState(String(rates.purchaseCost999PerGram));

  const handle999Change = (val: string) => {
    setRate999(val);
    const num = parseFloat(val);
    if (Number.isFinite(num) && num > 0) {
      setRate925(String(round2(num * 0.93)));
      setRate800(String(round2(num * 0.805)));
      setRate750(String(round2(num * 0.755)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const r999 = Math.max(1, parseFloat(rate999) || rates.rate999PerGram);
    const r925 = Math.max(1, parseFloat(rate925) || rates.rate925PerGram);
    const r800 = Math.max(1, parseFloat(rate800) || rates.rate800PerGram);
    const r750 = Math.max(1, parseFloat(rate750) || rates.rate750PerGram);
    const c999 = Math.max(1, parseFloat(cost999) || rates.purchaseCost999PerGram);

    const todayKey = new Date().toISOString().slice(0, 10);
    const filteredHistory = rates.history.filter((h) => h.date !== todayKey);
    const nextHistory = [...filteredHistory, { date: todayKey, rate999: r999, rate925: r925 }].slice(-14);

    onSave({
      rate999PerGram: round2(r999),
      rate925PerGram: round2(r925),
      rate800PerGram: round2(r800),
      rate750PerGram: round2(r750),
      purchaseCost999PerGram: round2(c999),
      updatedAt: new Date().toISOString(),
      history: nextHistory,
    });
  };

  const r999Num = parseFloat(rate999) || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-900">
              <TrendingUp className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {language === 'hi' ? 'आज का चाँदी रेट सेट करें' : "Today's Silver Rate"}
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                1 kg (999) ≈ ₹{(r999Num * 1000).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                999 Fine (₹/gram)
              </span>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={rate999}
                onChange={(e) => handle999Change(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                925 Sterling (₹/gram)
              </span>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={rate925}
                onChange={(e) => setRate925(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                800 Purity (₹/gram)
              </span>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={rate800}
                onChange={(e) => setRate800(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                750 Purity (₹/gram)
              </span>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={rate750}
                onChange={(e) => setRate750(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                {language === 'hi'
                  ? 'दुकान की खरीद लागत (999 ₹/g · मुनाफे के हिसाब के लिए)'
                  : 'Shop Purchase Cost (999 ₹/gram · for profit calculation)'}
              </span>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={cost999}
                onChange={(e) => setCost999(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {language === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="flex-1 h-12 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all"
            >
              {language === 'hi' ? 'रेट सेव करें' : 'Save Silver Rates'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
