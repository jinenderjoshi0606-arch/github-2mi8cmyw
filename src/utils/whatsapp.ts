import type { Bill, ShopProfile } from '../types';
import { formatINR } from './calculations';

export function buildWhatsappBillMessage(bill: Bill, shop: ShopProfile): string {
  const dateStr = new Date(bill.date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const header = `*${shop.shopName}*`;
  const sub = `${bill.gstMode === 'gst' ? 'Tax Invoice' : 'Estimate Bill'} · *${bill.invoiceNumber}* (${dateStr})`;
  const cust = `Customer: ${bill.customerName || 'Walk-in Customer'}`;

  const itemLines = bill.items.map(
    (item, i) =>
      `${i + 1}. ${item.name} (${item.purity}) - ${item.netWeight.toFixed(2)}g x ₹${item.ratePerGram}/g + Making ₹${Math.round(item.makingAmount)} = *${formatINR(item.lineTotal)}*`
  );

  const summary: string[] = [];
  summary.push(`Subtotal: ${formatINR(bill.subtotal)}`);
  if (bill.discountAmount > 0) {
    summary.push(`Discount: -${formatINR(bill.discountAmount)}`);
  }
  if (bill.gstMode === 'gst' && bill.gstPercent > 0) {
    summary.push(`GST (${bill.gstPercent}%): ${formatINR(bill.cgstAmount + bill.sgstAmount)}`);
  }
  if (bill.oldSilverAmount > 0) {
    summary.push(`Old Silver Less (${bill.oldSilverWeight.toFixed(2)}g): -${formatINR(bill.oldSilverAmount)}`);
  }
  summary.push(`*Net Payable: ${formatINR(bill.grandTotal)}*`);
  summary.push(`Paid (${bill.paymentMethod}): ${formatINR(bill.paidAmount)}`);
  if (bill.balanceDue > 0) {
    summary.push(`*Balance Due (Udhar): ${formatINR(bill.balanceDue)}*`);
  }

  const footer = `\nUPI: ${shop.upiId}\nPh: +91 ${shop.phone}\nThank you for visiting ${shop.shopName}!`;

  return [header, sub, cust, '', ...itemLines, '', ...summary, footer].join('\n');
}

export function buildWhatsappUrl(mobile: string, message: string): string {
  const digits = (mobile || '').replace(/\D/g, '');
  const phoneWithCode =
    digits.length === 10
      ? `91${digits}`
      : digits.startsWith('91') && digits.length === 12
        ? digits
        : digits;
  const encoded = encodeURIComponent(message);
  if (phoneWithCode.length >= 10) {
    return `https://wa.me/${phoneWithCode}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
