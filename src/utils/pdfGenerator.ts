import { jsPDF } from 'jspdf';
import type { Bill, ShopProfile } from '../types';

function formatPdfMoney(n: number): string {
  const safe = Number.isFinite(n) ? n : 0;
  return `Rs. ${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function downloadBillPdf(bill: Bill, shop: ShopProfile): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 16;

  // Header Band
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentW, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(shop.shopName.toUpperCase(), margin + 6, y + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(shop.tagline, margin + 6, y + 14.5);
  doc.text(`${shop.address}  |  Ph: +91 ${shop.phone}`, margin + 6, y + 19.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  const billTitle =
    bill.gstMode === 'gst' ? 'TAX INVOICE' : 'ESTIMATE / CASH MEMO';
  doc.text(billTitle, pageW - margin - 6, y + 9.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  if (bill.gstMode === 'gst' && shop.gstin) {
    doc.text(`GSTIN: ${shop.gstin}`, pageW - margin - 6, y + 15, { align: 'right' });
  }
  doc.text(
    `${bill.billingMode === 'wholesale' ? 'Wholesale' : 'Retail'} Bill`,
    pageW - margin - 6,
    y + 19.8,
    { align: 'right' }
  );

  y += 30;

  // Customer & Invoice Meta Box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, contentW, 24, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Billed To:', margin + 4, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(bill.customerName || 'Walk-in Customer', margin + 4, y + 11.5);
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  if (bill.customerMobile) {
    doc.text(`Mobile: +91 ${bill.customerMobile}`, margin + 4, y + 16.5);
  }
  if (bill.customerGstin) {
    doc.text(`Party GSTIN: ${bill.customerGstin}`, margin + 4, y + 21);
  } else if (bill.customerAddress) {
    doc.text(bill.customerAddress.slice(0, 52), margin + 4, y + 21);
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`Invoice No: ${bill.invoiceNumber}`, pageW - margin - 4, y + 6, {
    align: 'right',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const formattedDate = new Date(bill.date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.text(`Date: ${formattedDate}`, pageW - margin - 4, y + 11.5, {
    align: 'right',
  });
  doc.text(`Payment: ${bill.paymentMethod} (${bill.paymentStatus})`, pageW - margin - 4, y + 16.5, {
    align: 'right',
  });

  y += 30;

  // Table Header
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentW, 9, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  const colX = {
    idx: margin + 2.5,
    item: margin + 10,
    purity: margin + 74,
    qty: margin + 90,
    netWt: margin + 103,
    rate: margin + 124,
    making: margin + 146,
    total: pageW - margin - 2.5,
  };

  doc.text('#', colX.idx, y + 6);
  doc.text('Item Description', colX.item, y + 6);
  doc.text('Purity', colX.purity, y + 6);
  doc.text('Qty', colX.qty, y + 6);
  doc.text('Net Wt', colX.netWt, y + 6);
  doc.text('Rate/g', colX.rate, y + 6);
  doc.text('Making', colX.making, y + 6);
  doc.text('Amount', colX.total, y + 6, { align: 'right' });

  y += 12;

  // Table Rows
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);

  bill.items.forEach((item, index) => {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(String(index + 1), colX.idx, y);
    const shortName = item.name.length > 34 ? `${item.name.slice(0, 32)}..` : item.name;
    doc.text(shortName, colX.item, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${item.purity}`, colX.purity, y);
    doc.text(`${item.quantity}`, colX.qty, y);
    doc.text(`${item.netWeight.toFixed(2)}g`, colX.netWt, y);
    doc.text(`${item.ratePerGram.toFixed(1)}`, colX.rate, y);
    doc.text(`${item.makingAmount.toFixed(0)}`, colX.making, y);

    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoney(item.lineTotal), colX.total, y, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${item.category} | HSN ${item.hsnCode} | Gross ${item.grossWeight.toFixed(2)}g, Less ${item.lessWeight.toFixed(2)}g`,
      colX.item,
      y + 4
    );

    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y + 6.5, pageW - margin, y + 6.5);
    doc.setTextColor(15, 23, 42);
    y += 10.5;
  });

  y += 4;

  // Totals Section (Right Aligned)
  const summaryX = margin + 98;
  const valX = pageW - margin - 2.5;

  const drawSummaryRow = (label: string, val: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 8.8);
    doc.setTextColor(bold ? 15 : 71, bold ? 23 : 85, bold ? 42 : 105);
    doc.text(label, summaryX, y);
    doc.setTextColor(15, 23, 42);
    doc.text(val, valX, y, { align: 'right' });
    y += bold ? 6.5 : 5.2;
  };

  drawSummaryRow('Subtotal:', formatPdfMoney(bill.subtotal));
  if (bill.discountAmount > 0) {
    drawSummaryRow('Discount:', `- ${formatPdfMoney(bill.discountAmount)}`);
  }
  if (bill.gstMode === 'gst' && bill.gstPercent > 0) {
    drawSummaryRow('Taxable Value:', formatPdfMoney(bill.taxableAmount));
    drawSummaryRow(`CGST (${(bill.gstPercent / 2).toFixed(1)}%):`, formatPdfMoney(bill.cgstAmount));
    drawSummaryRow(`SGST (${(bill.gstPercent / 2).toFixed(1)}%):`, formatPdfMoney(bill.sgstAmount));
  }
  if (bill.oldSilverAmount > 0) {
    drawSummaryRow(
      `Less Old Silver (${bill.oldSilverWeight.toFixed(2)}g):`,
      `- ${formatPdfMoney(bill.oldSilverAmount)}`
    );
  }

  doc.setDrawColor(15, 23, 42);
  doc.line(summaryX, y - 1.5, valX, y - 1.5);
  y += 3;

  drawSummaryRow('NET PAYABLE:', formatPdfMoney(bill.grandTotal), true);
  drawSummaryRow('Paid Amount:', formatPdfMoney(bill.paidAmount));
  if (bill.balanceDue > 0) {
    drawSummaryRow('Balance (Udhar):', formatPdfMoney(bill.balanceDue), true);
  }

  // Footer
  y = Math.max(y + 12, 260);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageW - margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`UPI Payment: ${shop.upiId || 'N/A'}`, margin, y + 5.5);
  doc.text('Thank you for shopping with Silvora Traders!', pageW - margin, y + 5.5, {
    align: 'right',
  });

  doc.save(`${bill.invoiceNumber}_${(bill.customerName || 'Bill').replace(/\s+/g, '_')}.pdf`);
}
