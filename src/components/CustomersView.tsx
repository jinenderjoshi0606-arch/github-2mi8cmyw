import React, { useMemo, useState } from 'react';
import { Plus, Search, MessageCircle, FilePlus2, X, IndianRupee } from 'lucide-react';
import type { BillingMode, Customer, Language, ShopProfile } from '../types';
import { formatINR } from '../utils/calculations';
import { buildWhatsappUrl } from '../utils/whatsapp';

interface CustomersViewProps {
  customers: Customer[];
  shop: ShopProfile;
  language: Language;
  onSaveCustomer: (customer: Customer) => void;
  onReceiveUdhar: (customerId: string, amount: number) => void;
  onNewBillForCustomer: (customer: Customer) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  shop,
  language,
  onSaveCustomer,
  onReceiveUdhar,
  onNewBillForCustomer,
}) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'retail' | 'wholesale' | 'udhar'>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [type, setType] = useState<BillingMode>('retail');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');

  const [udharCustomer, setUdharCustomer] = useState<Customer | null>(null);
  const [udharPayInput, setUdharPayInput] = useState('');

  const totalUdhar = useMemo(
    () => customers.reduce((s, c) => s + c.udharBalance, 0),
    [customers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filterType === 'retail' && c.type !== 'retail') return false;
      if (filterType === 'wholesale' && c.type !== 'wholesale') return false;
      if (filterType === 'udhar' && c.udharBalance <= 0) return false;
      if (q) {
        return c.name.toLowerCase().includes(q) || c.mobile.includes(q);
      }
      return true;
    });
  }, [customers, search, filterType]);

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const newCust: Customer = {
      id: `cust-${Date.now()}`,
      name: name.trim() || 'Customer',
      mobile: mobile.replace(/\D/g, '').slice(-10),
      type,
      address: address.trim() || undefined,
      gstin: gstin.trim().toUpperCase() || undefined,
      totalSpent: 0,
      totalBills: 0,
      udharBalance: 0,
      createdAt: new Date().toISOString(),
    };
    onSaveCustomer(newCust);
    setName('');
    setMobile('');
    setAddress('');
    setGstin('');
    setShowAddModal(false);
  };

  const handleConfirmUdharPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!udharCustomer) return;
    const amt = Math.max(1, parseFloat(udharPayInput) || 0);
    onReceiveUdhar(udharCustomer.id, amt);
    setUdharCustomer(null);
  };

  return (
    <div className="space-y-4">
      {/* Top Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'कुल ग्राहक' : 'Total Customers'}
          </p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
            {customers.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'कुल बकाया (उधार)' : 'Total Pending Udhar'}
          </p>
          <p
            className={`text-xl font-extrabold font-mono tabular-nums mt-1 ${
              totalUdhar > 0 ? 'text-amber-700' : 'text-teal-700'
            }`}
          >
            {formatINR(totalUdhar)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="w-full h-11 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'hi' ? 'नया ग्राहक जोड़ें' : 'Add Customer'}</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              language === 'hi' ? 'ग्राहक का नाम या मोबाइल खोजें...' : 'Search by name or mobile...'
            }
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'retail', label: 'Retail' },
              { id: 'wholesale', label: 'Wholesale' },
              { id: 'udhar', label: 'Udhar Due' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filterType === f.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customers List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No customers found.</div>
        ) : (
          filtered.map((cust) => {
            const reminderMsg = `Namaste ${cust.name}, this is a polite reminder from *${shop.shopName}* regarding your pending balance of *${formatINR(cust.udharBalance)}*. UPI: ${shop.upiId}. Thank you!`;
            const waUrl = buildWhatsappUrl(cust.mobile, reminderMsg);

            return (
              <div
                key={cust.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{cust.name}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    <span className="font-mono">+91 {cust.mobile || 'N/A'}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="capitalize">{cust.type}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{cust.totalBills} bills</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      Total {formatINR(cust.totalSpent)}
                    </span>
                  </p>
                  {cust.address && <p className="text-xs text-slate-400 mt-0.5">{cust.address}</p>}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                  {cust.udharBalance > 0 && (
                    <div className="text-left sm:text-right mr-1">
                      <p className="text-[11px] font-semibold text-amber-700">Udhar Due</p>
                      <p className="font-mono tabular-nums text-sm font-extrabold text-amber-700">
                        {formatINR(cust.udharBalance)}
                      </p>
                    </div>
                  )}

                  {cust.udharBalance > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setUdharCustomer(cust);
                          setUdharPayInput(String(cust.udharBalance));
                        }}
                        className="min-h-[40px] px-3 rounded-xl bg-amber-100 text-amber-900 hover:bg-amber-200 text-xs font-semibold flex items-center gap-1"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        <span>Receive</span>
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Send Udhar Reminder on WhatsApp"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-teal-700 text-white hover:bg-teal-800"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onNewBillForCustomer(cust)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    <span>New Bill</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Add New Customer</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddCustomer} className="p-5 space-y-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Full Name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Mobile Number</span>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                />
              </label>
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1">Customer Type</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['retail', 'wholesale'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`h-10 rounded-xl text-xs font-semibold capitalize ${
                        type === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  Address (Optional)
                </span>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                />
              </label>
              {type === 'wholesale' && (
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    GSTIN (Optional)
                  </span>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm"
                  />
                </label>
              )}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 h-12 rounded-xl border border-slate-200 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-12 rounded-xl bg-slate-900 text-white text-sm font-semibold"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receive Udhar Modal */}
      {udharCustomer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Receive Payment · {udharCustomer.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Current Udhar: {formatINR(udharCustomer.udharBalance)}
              </p>
            </div>
            <form onSubmit={handleConfirmUdharPay} className="space-y-4">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  Amount Received (₹)
                </span>
                <input
                  type="number"
                  min="1"
                  max={udharCustomer.udharBalance}
                  required
                  value={udharPayInput}
                  onChange={(e) => setUdharPayInput(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-base font-bold"
                />
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setUdharCustomer(null)}
                  className="flex-1 h-11 rounded-xl border border-slate-200 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-slate-900 text-white text-sm font-semibold"
                >
                  Update Balance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
