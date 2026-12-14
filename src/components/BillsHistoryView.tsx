import React, { useMemo, useState } from 'react';
import { Search, Download, MessageCircle, Eye, Trash2 } from 'lucide-react';
import type { Bill, Language, ShopProfile } from '../types';
import { formatINR } from '../utils/calculations';
import { downloadBillPdf } from '../utils/pdfGenerator';
import { buildWhatsappBillMessage, buildWhatsappUrl } from '../utils/whatsapp';

interface BillsHistoryViewProps {
  bills: Bill[];
  shop: ShopProfile;
  language: Language;
  onViewBill: (bill: Bill) => void;
  onDeleteBill: (billId: string) => void;
}

export const BillsHistoryView: React.FC<BillsHistoryViewProps> = ({
  bills,
  shop,
  language,
  onViewBill,
  onDeleteBill,
}) => {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'retail' | 'wholesale'>('all');
  const [gstFilter, setGstFilter] = useState<'all' | 'gst' | 'non_gst'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'due'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills
      .filter((b) => {
        if (modeFilter !== 'all' && b.billingMode !== modeFilter) return false;
        if (gstFilter !== 'all' && b.gstMode !== gstFilter) return false;
        if (statusFilter === 'paid' && b.balanceDue > 0) return false;
        if (statusFilter === 'due' && b.balanceDue <= 0) return false;
        if (q) {
          const match =
            b.invoiceNumber.toLowerCase().includes(q) ||
            b.customerName.toLowerCase().includes(q) ||
            b.customerMobile.includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [bills, search, modeFilter, gstFilter, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              language === 'hi'
                ? 'बिल नंबर, ग्राहक नाम या मोबाइल से खोजें...'
                : 'Search invoice no, customer name, or mobile...'
            }
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(['all', 'retail', 'wholesale'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  modeFilter === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {m === 'all' ? 'All Types' : m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(['all', 'gst', 'non_gst'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGstFilter(g)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  gstFilter === g ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {g === 'all' ? 'GST & Non-GST' : g === 'gst' ? 'GST Only' : 'Without GST'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(['all', 'paid', 'due'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {st === 'all' ? 'All Status' : st === 'paid' ? 'Paid' : 'Udhar Due'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bills List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            {language === 'hi' ? 'पुराने बिल' : 'Saved Invoices'} ({filtered.length})
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Total: {formatINR(filtered.reduce((s, b) => s + b.grandTotal, 0))}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {language === 'hi' ? 'कोई बिल नहीं मिला।' : 'No matching bills found.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((bill) => {
              const waUrl = buildWhatsappUrl(
                bill.customerMobile,
                buildWhatsappBillMessage(bill, shop)
              );
              return (
                <div
                  key={bill.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onViewBill(bill)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                        {bill.invoiceNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {bill.customerName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(bill.date).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                      <span aria-hidden="true"> · </span>
                      <span className="capitalize">{bill.billingMode}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{bill.gstMode === 'gst' ? 'GST' : 'No-GST'}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{bill.items.length} item(s)</span>
                      {bill.customerMobile && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono">{bill.customerMobile}</span>
                        </>
                      )}
                    </p>
                  </button>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="font-mono tabular-nums text-base font-bold text-slate-900">
                        {formatINR(bill.grandTotal)}
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          bill.balanceDue > 0 ? 'text-amber-700' : 'text-teal-700'
                        }`}
                      >
                        {bill.balanceDue > 0
                          ? `Udhar ${formatINR(bill.balanceDue)}`
                          : `Paid · ${bill.paymentMethod}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onViewBill(bill)}
                        title="View Invoice"
                        aria-label={`View ${bill.invoiceNumber}`}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadBillPdf(bill, shop)}
                        title="Download PDF"
                        aria-label={`Download PDF ${bill.invoiceNumber}`}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Send on WhatsApp"
                        aria-label={`WhatsApp ${bill.invoiceNumber}`}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onDeleteBill(bill.id)}
                        title="Delete Bill"
                        aria-label={`Delete ${bill.invoiceNumber}`}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
