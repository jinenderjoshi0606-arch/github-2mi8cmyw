import React, { useState } from 'react';
import { X, Download, MessageCircle, Printer, Check, Copy, IndianRupee } from 'lucide-react';
import type { Bill, Language, ShopProfile } from '../types';
import { formatINR } from '../utils/calculations';
import { downloadBillPdf } from '../utils/pdfGenerator';
import { buildWhatsappBillMessage, buildWhatsappUrl } from '../utils/whatsapp';

interface InvoiceModalProps {
  bill: Bill;
  shop: ShopProfile;
  language: Language;
  onClose: () => void;
  onRecordPayment?: (billId: string, additionalPaid: number) => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  bill,
  shop,
  language,
  onClose,
  onRecordPayment,
}) => {
  const [copied, setCopied] = useState(false);
  const [payInput, setPayInput] = useState(String(bill.balanceDue || ''));
  const [showPayBox, setShowPayBox] = useState(false);

  const waMessage = buildWhatsappBillMessage(bill, shop);
  const waUrl = buildWhatsappUrl(bill.customerMobile, waMessage);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, parseFloat(payInput) || 0);
    if (amt > 0 && onRecordPayment) {
      onRecordPayment(bill.id, amt);
      setShowPayBox(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl max-h-[94vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-mono tabular-nums">
              {bill.invoiceNumber}
            </h2>
            <p className="text-xs text-slate-500">
              {bill.billingMode === 'wholesale' ? 'Wholesale' : 'Retail'}
              <span aria-hidden="true"> · </span>
              {bill.gstMode === 'gst' ? 'GST Invoice' : 'Without GST'}
              <span aria-hidden="true"> · </span>
              {bill.paymentStatus}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invoice preview"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Printable Invoice Content */}
        <div id="printable-invoice" className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-xl font-extrabold tracking-tight text-slate-900">
                {shop.shopName}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">{shop.tagline}</p>
              <p className="text-xs text-slate-500 mt-1">
                {shop.address} · +91 {shop.phone}
              </p>
              {bill.gstMode === 'gst' && shop.gstin && (
                <p className="text-xs font-mono text-slate-700 mt-1">
                  GSTIN: {shop.gstin}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold tracking-wider text-slate-500">
                {bill.gstMode === 'gst' ? 'TAX INVOICE' : 'ESTIMATE MEMO'}
              </p>
              <p className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                {bill.invoiceNumber}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {new Date(bill.date).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          {/* Customer Block */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm">
            <div>
              <p className="text-xs text-slate-500">Billed To</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {bill.customerName || 'Walk-in Customer'}
              </p>
              {bill.customerMobile && (
                <p className="text-xs font-mono text-slate-600 mt-0.5">
                  +91 {bill.customerMobile}
                </p>
              )}
              {bill.customerAddress && (
                <p className="text-xs text-slate-500 mt-0.5">{bill.customerAddress}</p>
              )}
              {bill.customerGstin && (
                <p className="text-xs font-mono text-slate-600 mt-0.5">
                  GSTIN: {bill.customerGstin}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-slate-500">Payment Mode</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {bill.paymentMethod} · {bill.paymentStatus}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                UPI: <span className="font-mono text-slate-700">{shop.upiId}</span>
              </p>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-2">Item & Purity</th>
                  <th className="py-2 px-2 text-right">Net Wt</th>
                  <th className="py-2 px-2 text-right">Rate/g</th>
                  <th className="py-2 px-2 text-right">Making</th>
                  <th className="py-2 pl-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bill.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-2">
                      <p className="font-medium text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.purity} · Qty {item.quantity} · Gross {item.grossWeight.toFixed(2)}g
                        {item.lessWeight > 0 ? ` · Less ${item.lessWeight.toFixed(2)}g` : ''}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {item.netWeight.toFixed(2)} g
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      ₹{item.ratePerGram.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatINR(item.makingAmount)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatINR(item.lineTotal, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex flex-col sm:items-end pt-3 border-t border-slate-200">
            <div className="w-full sm:w-72 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(bill.subtotal, true)}</span>
              </div>
              {bill.discountAmount > 0 && (
                <div className="flex justify-between text-teal-700">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-{formatINR(bill.discountAmount, true)}</span>
                </div>
              )}
              {bill.gstMode === 'gst' && bill.gstPercent > 0 && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST ({(bill.gstPercent / 2).toFixed(1)}%)</span>
                    <span className="font-mono tabular-nums">{formatINR(bill.cgstAmount, true)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST ({(bill.gstPercent / 2).toFixed(1)}%)</span>
                    <span className="font-mono tabular-nums">{formatINR(bill.sgstAmount, true)}</span>
                  </div>
                </>
              )}
              {bill.oldSilverAmount > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Old Silver ({bill.oldSilverWeight.toFixed(2)}g)</span>
                  <span className="font-mono tabular-nums">-{formatINR(bill.oldSilverAmount, true)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-900 text-base font-bold text-slate-900">
                <span>{language === 'hi' ? 'कुल देय राशि' : 'Net Payable'}</span>
                <span className="font-mono tabular-nums">{formatINR(bill.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600 pt-1">
                <span>Paid</span>
                <span className="font-mono tabular-nums">{formatINR(bill.paidAmount)}</span>
              </div>
              {bill.balanceDue > 0 && (
                <div className="flex justify-between text-xs font-semibold text-amber-700">
                  <span>Balance Due (Udhar)</span>
                  <span className="font-mono tabular-nums">{formatINR(bill.balanceDue)}</span>
                </div>
              )}
            </div>
          </div>

          {bill.notes && (
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Note: {bill.notes}
            </p>
          )}
        </div>

        {/* Receive Udhar Payment Inline Bar */}
        {bill.balanceDue > 0 && onRecordPayment && (
          <div className="no-print px-5 py-3 bg-amber-50 border-t border-amber-200/80">
            {!showPayBox ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-amber-900">
                  Pending Udhar: <span className="font-mono tabular-nums">{formatINR(bill.balanceDue)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPayInput(String(bill.balanceDue));
                    setShowPayBox(true);
                  }}
                  className="h-9 px-3.5 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 flex items-center gap-1.5"
                >
                  <IndianRupee className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'बकाया जमा करें' : 'Receive Balance'}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmPayment} className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max={bill.balanceDue}
                  step="1"
                  value={payInput}
                  onChange={(e) => setPayInput(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-lg border border-amber-300 bg-white font-mono tabular-nums text-sm font-semibold text-slate-900"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  Save Payment
                </button>
                <button
                  type="button"
                  onClick={() => setShowPayBox(false)}
                  className="h-10 px-3 rounded-lg border border-amber-300 text-xs font-medium text-amber-900"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        )}

        {/* Action Footer */}
        <div className="no-print p-4 border-t border-slate-200 bg-slate-50 grid grid-cols-2 sm:flex sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadBillPdf(bill, shop)}
            className="h-12 px-4 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{language === 'hi' ? 'PDF डाउनलोड' : 'Download PDF'}</span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-12 px-4 rounded-xl bg-teal-700 text-white text-xs sm:text-sm font-semibold hover:bg-teal-800 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{language === 'hi' ? 'WhatsApp भेजें' : 'WhatsApp Bill'}</span>
          </a>

          <button
            type="button"
            onClick={handleCopyText}
            className="h-12 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-100 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-4 h-4 text-teal-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Text'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-12 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-100 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>{language === 'hi' ? 'प्रिंट' : 'Print'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
