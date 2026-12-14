import React, { useState } from 'react';
import { X, Download, RotateCcw } from 'lucide-react';
import type { Language, ShopProfile, StoreState } from '../types';

interface ShopSettingsModalProps {
  profile: ShopProfile;
  language: Language;
  store: StoreState;
  onClose: () => void;
  onSave: (profile: ShopProfile) => void;
  onResetDemo: () => void;
}

export const ShopSettingsModal: React.FC<ShopSettingsModalProps> = ({
  profile,
  language,
  store,
  onClose,
  onSave,
  onResetDemo,
}) => {
  const [form, setForm] = useState<ShopProfile>(profile);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      shopName: form.shopName.trim() || 'Silvora Traders',
      defaultGstPercent: Math.max(0, Number(form.defaultGstPercent) || 0),
    });
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silvora_traders_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h2 className="text-base font-bold text-slate-900">
            {language === 'hi' ? 'दुकान की जानकारी और बैकअप' : 'Shop Profile & Backup'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Shop Name</span>
            <input
              type="text"
              required
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Tagline</span>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Shop Mobile</span>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">GSTIN</span>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Shop Address</span>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">UPI ID</span>
              <input
                type="text"
                value={form.upiId}
                onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Default GST %</span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="28"
                value={form.defaultGstPercent}
                onChange={(e) =>
                  setForm({ ...form, defaultGstPercent: parseFloat(e.target.value) || 0 })
                }
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="flex-1 h-11 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{language === 'hi' ? 'डेटा बैकअप डाउनलोड' : 'Export JSON Backup'}</span>
            </button>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="h-11 px-4 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{language === 'hi' ? 'डेमो डेटा रीसेट' : 'Reset Demo Data'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="h-11 px-4 rounded-xl bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 flex items-center justify-center gap-2"
              >
                <span>{language === 'hi' ? 'पक्का रीसेट करें?' : 'Confirm Reset'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {language === 'hi' ? 'बंद करें' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="flex-1 h-12 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              {language === 'hi' ? 'सेव करें' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
