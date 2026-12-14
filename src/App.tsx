import { useEffect, useState } from 'react';
import {
  Receipt,
  FileText,
  Package,
  Users,
  BarChart3,
  TrendingUp,
  Settings,
  Languages,
} from 'lucide-react';
import type {
  AppTab,
  Bill,
  Customer,
  ShopProfile,
  SilverRates,
  StockItem,
  StoreState,
} from './types';
import { createInitialSeedState, loadStore, saveStore } from './utils/storage';
import { formatINR, round2 } from './utils/calculations';
import { t } from './i18n/labels';
import { NewBillView } from './components/NewBillView';
import { BillsHistoryView } from './components/BillsHistoryView';
import { StockView } from './components/StockView';
import { CustomersView } from './components/CustomersView';
import { ReportsView } from './components/ReportsView';
import { RateModal } from './components/RateModal';
import { ShopSettingsModal } from './components/ShopSettingsModal';
import { InvoiceModal } from './components/InvoiceModal';

export default function App() {
  const [store, setStore] = useState<StoreState>(() => loadStore());
  const [activeTab, setActiveTab] = useState<AppTab>('new-bill');
  const [showRateModal, setShowRateModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [viewingBillId, setViewingBillId] = useState<string | null>(null);
  const [preselectedCustomer, setPreselectedCustomer] = useState<Customer | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const viewingBill = viewingBillId
    ? store.bills.find((b) => b.id === viewingBillId) || null
    : null;

  const handleToggleLanguage = () => {
    setStore((prev) => ({
      ...prev,
      language: prev.language === 'en' ? 'hi' : 'en',
    }));
  };

  const handleSaveRates = (updatedRates: SilverRates) => {
    setStore((prev) => ({
      ...prev,
      rates: updatedRates,
    }));
    setShowRateModal(false);
    showToast(
      store.language === 'hi' ? 'आज का चाँदी रेट सेव हो गया' : "Today's silver rate updated"
    );
  };

  const handleSaveShopProfile = (profile: ShopProfile) => {
    setStore((prev) => ({
      ...prev,
      shopProfile: profile,
    }));
    setShowSettingsModal(false);
    showToast(store.language === 'hi' ? 'दुकान सेटिंग्स सेव हुईं' : 'Shop settings saved');
  };

  const handleResetDemo = () => {
    const fresh = createInitialSeedState();
    setStore(fresh);
    showToast('Demo data restored');
  };

  const handleCreateBill = (newBill: Bill) => {
    setStore((prev) => {
      // 1. Deduct stock for linked items
      const nextStock = prev.stock.map((stk) => {
        const usedItems = newBill.items.filter((li) => li.stockItemId === stk.id);
        if (usedItems.length === 0) return stk;
        const usedQty = usedItems.reduce((s, li) => s + li.quantity, 0);
        const usedWeight = usedItems.reduce((s, li) => s + li.netWeight, 0);
        return {
          ...stk,
          quantity: Math.max(0, stk.quantity - usedQty),
          totalWeightGrams: Math.max(0, round2(stk.totalWeightGrams - usedWeight)),
          updatedAt: new Date().toISOString(),
        };
      });

      // 2. Upsert customer ledger
      let matchedCustomerId = newBill.customerId;
      let nextCustomers = [...prev.customers];

      if (!matchedCustomerId && newBill.customerMobile) {
        const byMobile = nextCustomers.find(
          (c) => c.mobile && c.mobile === newBill.customerMobile
        );
        if (byMobile) matchedCustomerId = byMobile.id;
      }

      if (matchedCustomerId) {
        nextCustomers = nextCustomers.map((c) =>
          c.id === matchedCustomerId
            ? {
                ...c,
                name: newBill.customerName || c.name,
                mobile: newBill.customerMobile || c.mobile,
                address: newBill.customerAddress || c.address,
                gstin: newBill.customerGstin || c.gstin,
                totalSpent: round2(c.totalSpent + newBill.grandTotal),
                totalBills: c.totalBills + 1,
                udharBalance: round2(c.udharBalance + newBill.balanceDue),
                lastBillDate: newBill.date,
              }
            : c
        );
      } else if (newBill.customerName && newBill.customerName !== 'Walk-in Customer') {
        const createdCustomer: Customer = {
          id: `cust-${Date.now()}`,
          name: newBill.customerName,
          mobile: newBill.customerMobile,
          type: newBill.billingMode,
          address: newBill.customerAddress,
          gstin: newBill.customerGstin,
          totalSpent: newBill.grandTotal,
          totalBills: 1,
          udharBalance: newBill.balanceDue,
          lastBillDate: newBill.date,
          createdAt: newBill.date,
        };
        matchedCustomerId = createdCustomer.id;
        nextCustomers = [createdCustomer, ...nextCustomers];
      }

      const finalBill: Bill = {
        ...newBill,
        customerId: matchedCustomerId,
      };

      return {
        ...prev,
        stock: nextStock,
        customers: nextCustomers,
        bills: [finalBill, ...prev.bills],
      };
    });

    setPreselectedCustomer(null);
    setViewingBillId(newBill.id);
    showToast(`Bill ${newBill.invoiceNumber} saved`);
  };

  const handleRecordBillPayment = (billId: string, additionalPaid: number) => {
    setStore((prev) => {
      const target = prev.bills.find((b) => b.id === billId);
      if (!target) return prev;
      const applied = Math.min(target.balanceDue, Math.max(0, additionalPaid));
      const nextPaid = round2(target.paidAmount + applied);
      const nextDue = Math.max(0, round2(target.grandTotal - nextPaid));
      const nextStatus = nextDue <= 0 ? 'Paid' : 'Partial';

      const nextBills = prev.bills.map((b) =>
        b.id === billId
          ? {
              ...b,
              paidAmount: nextPaid,
              balanceDue: nextDue,
              paymentStatus: nextStatus as Bill['paymentStatus'],
            }
          : b
      );

      const nextCustomers = target.customerId
        ? prev.customers.map((c) =>
            c.id === target.customerId
              ? { ...c, udharBalance: Math.max(0, round2(c.udharBalance - applied)) }
              : c
          )
        : prev.customers;

      return {
        ...prev,
        bills: nextBills,
        customers: nextCustomers,
      };
    });
    showToast(`Payment ${formatINR(additionalPaid)} recorded`);
  };

  const handleDeleteBill = (billId: string) => {
    setStore((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== billId),
    }));
    showToast('Bill removed');
  };

  const handleSaveStockItem = (item: StockItem) => {
    setStore((prev) => {
      const exists = prev.stock.some((s) => s.id === item.id);
      return {
        ...prev,
        stock: exists
          ? prev.stock.map((s) => (s.id === item.id ? item : s))
          : [item, ...prev.stock],
      };
    });
    showToast(`${item.name} saved to stock`);
  };

  const handleDeleteStockItem = (id: string) => {
    setStore((prev) => ({
      ...prev,
      stock: prev.stock.filter((s) => s.id !== id),
    }));
    showToast('Stock item deleted');
  };

  const handleQuickRestock = (id: string, addQty: number, addWeight: number) => {
    setStore((prev) => ({
      ...prev,
      stock: prev.stock.map((s) =>
        s.id === id
          ? {
              ...s,
              quantity: s.quantity + addQty,
              totalWeightGrams: round2(s.totalWeightGrams + addWeight),
              updatedAt: new Date().toISOString(),
            }
          : s
      ),
    }));
    showToast(`Added +${addQty} pcs to stock`);
  };

  const handleSaveCustomer = (cust: Customer) => {
    setStore((prev) => ({
      ...prev,
      customers: [cust, ...prev.customers],
    }));
    showToast(`${cust.name} added`);
  };

  const handleReceiveCustomerUdhar = (customerId: string, amount: number) => {
    setStore((prev) => {
      let remaining = amount;
      const nextBills = prev.bills.map((b) => {
        if (b.customerId === customerId && b.balanceDue > 0 && remaining > 0) {
          const pay = Math.min(b.balanceDue, remaining);
          remaining = round2(remaining - pay);
          const nextPaid = round2(b.paidAmount + pay);
          const nextDue = Math.max(0, round2(b.grandTotal - nextPaid));
          return {
            ...b,
            paidAmount: nextPaid,
            balanceDue: nextDue,
            paymentStatus: (nextDue <= 0 ? 'Paid' : 'Partial') as Bill['paymentStatus'],
          };
        }
        return b;
      });

      const nextCustomers = prev.customers.map((c) =>
        c.id === customerId
          ? { ...c, udharBalance: Math.max(0, round2(c.udharBalance - amount)) }
          : c
      );

      return {
        ...prev,
        bills: nextBills,
        customers: nextCustomers,
      };
    });
    showToast(`Udhar payment ${formatINR(amount)} received`);
  };

  const handleNewBillForCustomer = (customer: Customer) => {
    setPreselectedCustomer(customer);
    setActiveTab('new-bill');
  };

  const navItems: Array<{ id: AppTab; label: string; icon: typeof Receipt }> = [
    { id: 'new-bill', label: t(store.language, 'navNewBill'), icon: Receipt },
    { id: 'bills', label: t(store.language, 'navBills'), icon: FileText },
    { id: 'stock', label: t(store.language, 'navStock'), icon: Package },
    { id: 'customers', label: t(store.language, 'navCustomers'), icon: Users },
    { id: 'reports', label: t(store.language, 'navReports'), icon: BarChart3 },
  ];

  const todaySales = store.bills
    .filter((b) => b.date.slice(0, 10) === new Date().toISOString().slice(0, 10))
    .reduce((s, b) => s + b.grandTotal, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="px-5 py-5 border-b border-slate-100">
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
            {store.shopProfile.shopName}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {t(store.language, 'subtitle')}
          </p>
        </div>

        {/* Today's Silver Rate Card in Sidebar */}
        <div className="p-4 border-b border-slate-100">
          <button
            type="button"
            onClick={() => setShowRateModal(true)}
            className="w-full text-left p-3.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>{t(store.language, 'todaysRate')}</span>
              <TrendingUp className="w-3.5 h-3.5 text-teal-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
              <div>
                <span className="text-[11px] text-slate-400">999</span>
                <p className="text-base font-bold">₹{store.rates.rate999PerGram}/g</p>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400">925</span>
                <p className="text-base font-bold">₹{store.rates.rate925PerGram}/g</p>
              </div>
            </div>
          </button>
        </div>

        {/* Desktop Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t border-slate-100 space-y-1.5">
          <button
            type="button"
            onClick={handleToggleLanguage}
            className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Languages className="w-4 h-4" />
              <span>Language</span>
            </span>
            <span className="font-mono">{store.language === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            <span>{t(store.language, 'shopSettings')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-3.5 bg-white/95 backdrop-blur-md border-b border-slate-200 flex items-center justify-between gap-2">
        <span className="text-base font-extrabold tracking-tight text-slate-900 truncate">
          {store.shopProfile.shopName}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowRateModal(true)}
            className="h-9 px-2.5 rounded-lg bg-slate-900 text-white text-xs font-mono tabular-nums font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>999 ₹{store.rates.rate999PerGram}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleLanguage}
            aria-label="Toggle Language"
            className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            {store.language === 'en' ? 'हिं' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            aria-label="Shop Settings"
            className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
          {/* Desktop Context Header */}
          <div className="hidden lg:flex items-center justify-between gap-4 pb-2">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {store.shopProfile.address}
                <span aria-hidden="true"> · </span>
                Today Sales:{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {formatINR(todaySales)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRateModal(true)}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <TrendingUp className="w-4 h-4 text-teal-700" />
              <span>
                {t(store.language, 'updateRate')} · 999 ₹{store.rates.rate999PerGram}/g
              </span>
            </button>
          </div>

          {activeTab === 'new-bill' && (
            <NewBillView
              rates={store.rates}
              shop={store.shopProfile}
              stock={store.stock}
              customers={store.customers}
              existingBills={store.bills}
              language={store.language}
              preselectedCustomer={preselectedCustomer}
              onClearPreselectedCustomer={() => setPreselectedCustomer(null)}
              onCreateBill={handleCreateBill}
            />
          )}

          {activeTab === 'bills' && (
            <BillsHistoryView
              bills={store.bills}
              shop={store.shopProfile}
              language={store.language}
              onViewBill={(b) => setViewingBillId(b.id)}
              onDeleteBill={handleDeleteBill}
            />
          )}

          {activeTab === 'stock' && (
            <StockView
              stock={store.stock}
              rates={store.rates}
              language={store.language}
              onSaveItem={handleSaveStockItem}
              onDeleteItem={handleDeleteStockItem}
              onQuickRestock={handleQuickRestock}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersView
              customers={store.customers}
              shop={store.shopProfile}
              language={store.language}
              onSaveCustomer={handleSaveCustomer}
              onReceiveUdhar={handleReceiveCustomerUdhar}
              onNewBillForCustomer={handleNewBillForCustomer}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView bills={store.bills} language={store.language} />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (62px) */}
      <nav
        aria-label="Primary mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-[62px] items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-slate-900' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className={`text-[11px] tracking-tight truncate max-w-full px-1 ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed top-16 lg:top-6 right-4 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      {/* Modals */}
      {showRateModal && (
        <RateModal
          rates={store.rates}
          language={store.language}
          onClose={() => setShowRateModal(false)}
          onSave={handleSaveRates}
        />
      )}

      {showSettingsModal && (
        <ShopSettingsModal
          profile={store.shopProfile}
          language={store.language}
          store={store}
          onClose={() => setShowSettingsModal(false)}
          onSave={handleSaveShopProfile}
          onResetDemo={handleResetDemo}
        />
      )}

      {viewingBill && (
        <InvoiceModal
          bill={viewingBill}
          shop={store.shopProfile}
          language={store.language}
          onClose={() => setViewingBillId(null)}
          onRecordPayment={handleRecordBillPayment}
        />
      )}
    </div>
  );
}
