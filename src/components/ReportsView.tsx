import React, { useMemo, useState } from 'react';
import type { Bill, Language, ProductCategory } from '../types';
import { PRODUCT_CATEGORIES, formatINR } from '../utils/calculations';

interface ReportsViewProps {
  bills: Bill[];
  language: Language;
}

type RangeFilter = 'today' | 'week' | 'month' | 'all';

export const ReportsView: React.FC<ReportsViewProps> = ({ bills, language }) => {
  const [range, setRange] = useState<RangeFilter>('today');

  const filteredBills = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);

    return bills.filter((b) => {
      const bDate = new Date(b.date);
      if (range === 'today') {
        return b.date.slice(0, 10) === todayKey;
      }
      if (range === 'week') {
        const diff = (now.getTime() - bDate.getTime()) / (1000 * 60 * 60 * 24);
        return diff <= 7;
      }
      if (range === 'month') {
        return (
          bDate.getMonth() === now.getMonth() &&
          bDate.getFullYear() === now.getFullYear()
        );
      }
      return true;
    });
  }, [bills, range]);

  const metrics = useMemo(() => {
    const totalSales = filteredBills.reduce((s, b) => s + b.grandTotal, 0);
    const totalProfit = filteredBills.reduce((s, b) => s + b.estimatedProfit, 0);
    const totalCollected = filteredBills.reduce((s, b) => s + b.paidAmount, 0);
    const totalUdhar = filteredBills.reduce((s, b) => s + b.balanceDue, 0);
    const totalWeight = filteredBills.reduce(
      (s, b) => s + b.items.reduce((acc, i) => acc + i.netWeight, 0),
      0
    );
    const retailSales = filteredBills
      .filter((b) => b.billingMode === 'retail')
      .reduce((s, b) => s + b.grandTotal, 0);
    const wholesaleSales = filteredBills
      .filter((b) => b.billingMode === 'wholesale')
      .reduce((s, b) => s + b.grandTotal, 0);
    const gstSales = filteredBills
      .filter((b) => b.gstMode === 'gst')
      .reduce((s, b) => s + b.grandTotal, 0);
    const nonGstSales = filteredBills
      .filter((b) => b.gstMode === 'non_gst')
      .reduce((s, b) => s + b.grandTotal, 0);
    const totalGstTax = filteredBills.reduce(
      (s, b) => s + b.cgstAmount + b.sgstAmount,
      0
    );

    const marginPercent = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

    return {
      totalSales,
      totalProfit,
      totalCollected,
      totalUdhar,
      totalWeight,
      retailSales,
      wholesaleSales,
      gstSales,
      nonGstSales,
      totalGstTax,
      marginPercent,
    };
  }, [filteredBills]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<ProductCategory, { revenue: number; weight: number; qty: number }> = {
      'Silver Jewellery': { revenue: 0, weight: 0, qty: 0 },
      'Silver Coins': { revenue: 0, weight: 0, qty: 0 },
      'Silver Articles': { revenue: 0, weight: 0, qty: 0 },
      'Gift Items': { revenue: 0, weight: 0, qty: 0 },
    };
    filteredBills.forEach((b) => {
      b.items.forEach((item) => {
        if (map[item.category]) {
          map[item.category].revenue += item.lineTotal;
          map[item.category].weight += item.netWeight;
          map[item.category].qty += item.quantity;
        }
      });
    });
    return PRODUCT_CATEGORIES.map((cat) => ({
      category: cat,
      ...map[cat],
    }));
  }, [filteredBills]);

  const last7DaysChart = useMemo(() => {
    const days: Array<{ key: string; label: string; sales: number; profit: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      const dayBills = bills.filter((b) => b.date.slice(0, 10) === key);
      days.push({
        key,
        label,
        sales: dayBills.reduce((s, b) => s + b.grandTotal, 0),
        profit: dayBills.reduce((s, b) => s + b.estimatedProfit, 0),
      });
    }
    const maxSales = Math.max(1000, ...days.map((d) => d.sales));
    return { days, maxSales };
  }, [bills]);

  return (
    <div className="space-y-4">
      {/* Period Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {language === 'hi' ? 'बिक्री और मुनाफे का हिसाब' : 'Sales & Profit Summary'}
          </h2>
          <p className="text-xs text-slate-500">
            {filteredBills.length} bills in selected period
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {(
            [
              { id: 'today', label: language === 'hi' ? 'आज' : 'Today' },
              { id: 'week', label: language === 'hi' ? '7 दिन' : '7 Days' },
              { id: 'month', label: language === 'hi' ? 'इस माह' : 'Month' },
              { id: 'all', label: language === 'hi' ? 'सभी' : 'All' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                range === r.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'कुल बिक्री' : 'Total Sales'}
          </p>
          <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
            {formatINR(metrics.totalSales)}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            Collected: {formatINR(metrics.totalCollected)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'अनुमानित मुनाफा' : 'Estimated Profit'}
          </p>
          <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-teal-700 mt-1">
            {formatINR(metrics.totalProfit)}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            Margin: {metrics.marginPercent.toFixed(1)}%
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'बिकी हुई चाँदी' : 'Silver Weight Sold'}
          </p>
          <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
            {metrics.totalWeight.toFixed(1)} g
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {(metrics.totalWeight / 1000).toFixed(3)} kg
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'बकाया (उधार)' : 'Pending Udhar'}
          </p>
          <p
            className={`text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-1 ${
              metrics.totalUdhar > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {formatINR(metrics.totalUdhar)}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            GST Collected: {formatINR(metrics.totalGstTax)}
          </p>
        </div>
      </div>

      {/* 7-Day Daily Sales Bar Chart + Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 7-Day Trend */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              {language === 'hi' ? 'पिछले 7 दिनों की बिक्री' : 'Last 7 Days Sales & Profit'}
            </h3>
            <span className="text-xs text-slate-500">Daily Revenue</span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {last7DaysChart.days.map((d) => {
              const barPct = Math.max(4, Math.round((d.sales / last7DaysChart.maxSales) * 100));
              const profitPct =
                d.sales > 0 ? Math.max(4, Math.round((d.profit / last7DaysChart.maxSales) * 100)) : 0;
              return (
                <div key={d.key} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <span className="text-[10px] font-mono tabular-nums text-slate-600 truncate max-w-full">
                    {d.sales > 0 ? `₹${Math.round(d.sales / 1000)}k` : '—'}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end justify-center gap-0.5">
                    <div
                      className="w-full bg-slate-900 rounded-t-md transition-all"
                      style={{ height: `${barPct}%` }}
                      title={`Sales: ${formatINR(d.sales)}`}
                    />
                    {profitPct > 0 && (
                      <div
                        className="w-2.5 bg-teal-600 rounded-t-md transition-all shrink-0"
                        style={{ height: `${profitPct}%` }}
                        title={`Profit: ${formatINR(d.profit)}`}
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{d.label}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-900 inline-block" />
              Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 inline-block" />
              Estimated Profit
            </span>
          </div>
        </div>

        {/* Category & Channel Breakdown */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              {language === 'hi' ? 'श्रेणी के अनुसार बिक्री' : 'Category Breakdown'}
            </h3>
            <div className="divide-y divide-slate-100">
              {categoryBreakdown.map((c) => (
                <div key={c.category} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{c.category}</p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      {c.qty} pcs · {c.weight.toFixed(1)} g
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {formatINR(c.revenue)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-2.5 text-sm">
            <h3 className="text-sm font-bold text-slate-900">
              {language === 'hi' ? 'बिल प्रकार विवरण' : 'Billing Mode Split'}
            </h3>
            <div className="flex justify-between py-1">
              <span className="text-slate-600">Retail Sales</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatINR(metrics.retailSales)}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-600">Wholesale Sales</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatINR(metrics.wholesaleSales)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-t border-slate-100 pt-2">
              <span className="text-slate-600">GST Invoices</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatINR(metrics.gstSales)}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-600">Without GST Bills</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatINR(metrics.nonGstSales)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
