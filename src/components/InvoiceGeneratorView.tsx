import React, { useState } from 'react';
import { useBiz } from '../context/BizContext';
import { Invoice, InvoiceItem } from '../types';
import { formatINR, calculateGSTValues, numberToIndianWords } from '../utils/calculations';
import { LetterheadInvoiceModal } from './LetterheadInvoiceModal';
import {
  FileText,
  Plus,
  Printer,
  Eye,
  Trash2,
  CheckCircle,
  Building,
  ArrowRightLeft,
  Sparkles,
  HelpCircle,
  Calendar,
  Layers,
} from 'lucide-react';

export const InvoiceGeneratorView: React.FC = () => {
  const { invoices, createInvoice, updateInvoice, deleteInvoice, parties, company } = useBiz();

  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form State for New Invoice
  const [invoiceNo, setInvoiceNo] = useState(`INV-${new Date().getFullYear()}-${(invoices.length + 1).toString().padStart(3, '0')}`);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [poNumber, setPoNumber] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState<string>(parties[0]?.id || '');
  const [partyName, setPartyName] = useState(parties[0]?.name || '');
  const [partyAddress, setPartyAddress] = useState(parties[0]?.address || '');
  const [partyCity, setPartyCity] = useState(parties[0]?.city || '');
  const [partyState, setPartyState] = useState(parties[0]?.state || 'Maharashtra');
  const [partyGstin, setPartyGstin] = useState(parties[0]?.gstin || '');
  const [partyPan, setPartyPan] = useState(parties[0]?.pan || '');
  const [placeOfSupply, setPlaceOfSupply] = useState('Maharashtra (27)');
  
  // Intrastate vs Interstate state
  const [isInterstate, setIsInterstate] = useState<boolean>(false);

  // Line items state
  const [items, setItems] = useState<
    Omit<InvoiceItem, 'cgstAmount' | 'sgstAmount' | 'igstAmount' | 'taxableAmount' | 'totalAmount'>[]
  >([
    {
      id: 'item-1',
      description: 'Billboard / Media Display Rental Charges',
      hsnSac: '998361',
      quantity: 1,
      unit: 'Month',
      rate: 125000,
      discount: 0,
      gstRate: 18,
    },
  ]);

  const [notes, setNotes] = useState('Payment requested via NEFT / RTGS / IMPS to our company bank account.');

  // Handle party selection change
  const handlePartySelect = (pId: string) => {
    setSelectedPartyId(pId);
    const party = parties.find((p) => p.id === pId);
    if (party) {
      setPartyName(party.name);
      setPartyAddress(party.address);
      setPartyCity(party.city);
      setPartyState(party.state);
      setPartyGstin(party.gstin);
      setPartyPan(party.pan);
      setPlaceOfSupply(`${party.state} (${party.stateCode})`);

      // Auto-detect interstate if party state differs from company state
      const isDiffState = party.state.toLowerCase() !== company.state.toLowerCase();
      setIsInterstate(isDiffState);
    }
  };

  // Add line item
  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        description: '',
        hsnSac: '998361',
        quantity: 1,
        unit: 'Month',
        rate: 0,
        discount: 0,
        gstRate: 18,
      },
    ]);
  };

  // Remove line item
  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Update line item
  const handleItemChange = (index: number, field: string, val: any) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  // Compute live totals
  const liveCalculation = calculateGSTValues(items, isInterstate);

  // Handle Save
  const handleSaveInvoice = async (openPrintModal = false) => {
    setFormError(null);
    if (!partyName.trim()) {
      setFormError('Please enter or select a recipient party.');
      return;
    }

    setSavingInvoice(true);
    try {
      const calculated = calculateGSTValues(items, isInterstate);

      const newInv = await createInvoice({
        invoiceNo,
        invoiceDate,
        dueDate,
        poNumber: poNumber || undefined,
        partyId: selectedPartyId || 'custom-party',
        partyName,
        partyAddress,
        partyCity,
        partyState,
        partyGstin,
        partyPan: partyPan || undefined,
        placeOfSupply,
        isInterstate,
        items: calculated.items,
        subTotal: calculated.subTotal,
        totalCgst: calculated.totalCgst,
        totalSgst: calculated.totalSgst,
        totalIgst: calculated.totalIgst,
        totalTax: calculated.totalTax,
        roundOff: calculated.roundOff,
        grandTotal: calculated.grandTotal,
        amountInWords: calculated.amountInWords,
        notes,
        status: 'Sent',
        paymentReceived: 0,
        balanceDue: calculated.grandTotal,
      });

      if (openPrintModal) {
        setSelectedInvoiceForPrint(newInv);
      }

      setActiveTab('list');
      setInvoiceNo(`INV-${new Date().getFullYear()}-${(invoices.length + 2).toString().padStart(3, '0')}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save invoice.');
    } finally {
      setSavingInvoice(false);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const matchesFilter = filterStatus === 'all' || inv.status.toLowerCase() === filterStatus.toLowerCase();
    const matchesSearch =
      inv.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.partyName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Tab Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-neutral-200">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              All Invoices ({invoices.length})
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                activeTab === 'create'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create GST Invoice</span>
            </button>
          </div>
        </div>

        {activeTab === 'list' && (
          <div className="flex items-center gap-3">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-xs font-semibold bg-neutral-50 border border-neutral-300 rounded-lg px-2.5 py-1.5 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="sent">Sent / Unpaid</option>
              <option value="paid">Fully Paid</option>
              <option value="draft">Draft</option>
            </select>

            <input
              type="text"
              placeholder="Search invoice or party..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-48 sm:w-60 px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg focus:outline-hidden"
            />
          </div>
        )}
      </div>

      {/* VIEW: INVOICE LIST */}
      {activeTab === 'list' && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-neutral-200">
              <div className="text-xs text-neutral-500 font-medium">Total Invoiced</div>
              <div className="text-lg font-bold text-neutral-900 mt-1 font-mono tabular-nums">
                {formatINR(invoices.reduce((acc, i) => acc + i.grandTotal, 0))}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">{invoices.length} Invoices Issued</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200">
              <div className="text-xs text-neutral-500 font-medium">Total GST Collected</div>
              <div className="text-lg font-bold text-neutral-900 mt-1 font-mono tabular-nums">
                {formatINR(invoices.reduce((acc, i) => acc + i.totalTax, 0))}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">CGST + SGST + IGST</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200">
              <div className="text-xs text-neutral-500 font-medium">Total Paid / Received</div>
              <div className="text-lg font-bold text-emerald-700 mt-1 font-mono tabular-nums">
                {formatINR(invoices.reduce((acc, i) => acc + i.paymentReceived, 0))}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">Settled receivables</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200">
              <div className="text-xs text-neutral-500 font-medium">Outstanding Balance</div>
              <div className="text-lg font-bold text-rose-700 mt-1 font-mono tabular-nums">
                {formatINR(invoices.reduce((acc, i) => acc + i.balanceDue, 0))}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">Due from clients</div>
            </div>
          </div>

          {/* Invoice Records Table */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-neutral-100 text-neutral-700 font-semibold border-b border-neutral-200">
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date & Due</th>
                    <th className="py-3 px-4">Billed Party / Client</th>
                    <th className="py-3 px-3 text-center">GST Regime</th>
                    <th className="py-3 px-3 text-right">Taxable</th>
                    <th className="py-3 px-3 text-right">GST Tax</th>
                    <th className="py-3 px-3 text-right font-bold text-neutral-900">Grand Total</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-neutral-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-neutral-900">
                        {inv.invoiceNo}
                      </td>

                      <td className="py-3 px-4 text-neutral-600">
                        <div>{inv.invoiceDate}</div>
                        <div className="text-[10px] text-neutral-500">Due: {inv.dueDate}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-neutral-900">{inv.partyName}</div>
                        <div className="text-[11px] text-neutral-500 font-mono">
                          {inv.partyGstin || 'No GSTIN'}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded ${
                          inv.isInterstate
                            ? 'bg-purple-100 text-purple-900'
                            : 'bg-blue-100 text-blue-900'
                        }`}>
                          {inv.isInterstate ? 'Interstate (IGST)' : 'Intrastate (CGST+SGST)'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-600">
                        {formatINR(inv.subTotal)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-700">
                        {formatINR(inv.totalTax)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-neutral-900">
                        {formatINR(inv.grandTotal)}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() =>
                            updateInvoice(inv.id, {
                              status: inv.status === 'Paid' ? 'Sent' : 'Paid',
                              paymentReceived: inv.status === 'Paid' ? 0 : inv.grandTotal,
                              balanceDue: inv.status === 'Paid' ? inv.grandTotal : 0,
                            })
                          }
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                            inv.status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {inv.status}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedInvoiceForPrint(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-neutral-900 bg-white border border-neutral-300 rounded hover:bg-neutral-100 transition-colors cursor-pointer"
                            title="Preview Letterhead & Print"
                          >
                            <Eye className="w-3.5 h-3.5 text-neutral-600" />
                            <span>Letterhead</span>
                          </button>

                          <button
                            onClick={() => {
                              setSelectedInvoiceForPrint(inv);
                              setTimeout(() => window.print(), 250);
                            }}
                            className="p-1 text-neutral-500 hover:text-neutral-900 rounded hover:bg-neutral-100 transition-colors cursor-pointer"
                            title="Direct Print"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {confirmDeleteId === inv.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={async () => {
                                  await deleteInvoice(inv.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-0.5 text-[11px] font-semibold bg-rose-600 text-white rounded hover:bg-rose-700 cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-0.5 text-[11px] font-semibold bg-neutral-100 text-neutral-700 rounded hover:bg-neutral-200 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(inv.id)}
                              className="p-1 text-neutral-400 hover:text-rose-600 rounded hover:bg-neutral-100 transition-colors cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-neutral-500 text-xs">
                        No invoices found. Click "Create GST Invoice" to generate your first tax invoice.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: CREATE NEW INVOICE */}
      {activeTab === 'create' && (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs p-6 space-y-6">
          <div className="border-b border-neutral-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                New GST Tax Invoice Generator
              </h2>
              <p className="text-xs text-neutral-500">
                Create and calculate GST with Intrastate (CGST + SGST) or Interstate (IGST) support, outputting onto your company letterhead.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('list')}
                className="px-3.5 py-1.5 text-xs font-semibold border border-neutral-300 rounded-lg text-neutral-700 hover:bg-neutral-50"
              >
                Back to List
              </button>
              <button
                disabled={savingInvoice}
                onClick={() => void handleSaveInvoice(true)}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{savingInvoice ? 'Saving...' : 'Save & Print Letterhead'}</span>
              </button>
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {formError}
            </div>
          )}

          {/* Form Header Info */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block text-neutral-700 font-bold mb-1">Invoice Number</label>
              <input
                type="text"
                required
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-md font-mono"
              />
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">Invoice Date</label>
              <input
                type="date"
                required
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">Payment Due Date</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">P.O. / Work Order Ref</label>
              <input
                type="text"
                placeholder="Optional PO-1234"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-md font-mono"
              />
            </div>
          </div>

          {/* Recipient Party & GST Mode Selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 rounded-xl bg-neutral-50 border border-neutral-200">
            {/* Party Selection */}
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-neutral-800 uppercase text-[11px] tracking-wider">
                  Billed Party (Customer / Client)
                </span>
                <span className="text-neutral-500 text-[11px]">Select from master</span>
              </div>

              <select
                value={selectedPartyId}
                onChange={(e) => handlePartySelect(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md font-semibold text-neutral-800"
              >
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.state} - {p.gstin || 'Unregistered'})
                  </option>
                ))}
              </select>

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Party Name"
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-neutral-300 rounded-md font-semibold"
                />
                <input
                  type="text"
                  placeholder="Full Address"
                  value={partyAddress}
                  onChange={(e) => setPartyAddress(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-neutral-300 rounded-md"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={partyCity}
                    onChange={(e) => setPartyCity(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-neutral-300 rounded-md"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={partyState}
                    onChange={(e) => setPartyState(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-neutral-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <input
                    type="text"
                    placeholder="GSTIN"
                    value={partyGstin}
                    onChange={(e) => setPartyGstin(e.target.value.toUpperCase())}
                    className="w-full px-3 py-1.5 bg-white border border-neutral-300 rounded-md uppercase"
                  />
                  <input
                    type="text"
                    placeholder="PAN"
                    value={partyPan}
                    onChange={(e) => setPartyPan(e.target.value.toUpperCase())}
                    className="w-full px-3 py-1.5 bg-white border border-neutral-300 rounded-md uppercase"
                  />
                </div>
              </div>
            </div>

            {/* GST Calculation Mode: Intrastate vs Interstate */}
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-neutral-800 uppercase text-[11px] tracking-wider">
                  GST Calculation Engine (Place of Supply)
                </span>
                <span className="text-neutral-500 text-[11px]">Supplier: {company.state} ({company.stateCode})</span>
              </div>

              {/* Two Option Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => setIsInterstate(false)}
                  className={`p-3.5 rounded-lg border-2 cursor-pointer transition-all ${
                    !isInterstate
                      ? 'border-blue-600 bg-blue-50/70 text-blue-950 shadow-xs'
                      : 'border-neutral-200 bg-white hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">Intra-State Supply</span>
                    <input
                      type="radio"
                      checked={!isInterstate}
                      onChange={() => setIsInterstate(false)}
                      className="accent-blue-600 cursor-pointer"
                    />
                  </div>
                  <div className="text-[11px] font-semibold text-blue-900 mt-1">
                    CGST (50%) + SGST (50%)
                  </div>
                  <p className="text-[10px] text-neutral-600 mt-1 leading-normal">
                    Applied when recipient is in <strong>{company.state}</strong> (Same state supply).
                  </p>
                </div>

                <div
                  onClick={() => setIsInterstate(true)}
                  className={`p-3.5 rounded-lg border-2 cursor-pointer transition-all ${
                    isInterstate
                      ? 'border-purple-600 bg-purple-50/70 text-purple-950 shadow-xs'
                      : 'border-neutral-200 bg-white hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">Inter-State Supply</span>
                    <input
                      type="radio"
                      checked={isInterstate}
                      onChange={() => setIsInterstate(true)}
                      className="accent-purple-600 cursor-pointer"
                    />
                  </div>
                  <div className="text-[11px] font-semibold text-purple-900 mt-1">
                    IGST (100%)
                  </div>
                  <p className="text-[10px] text-neutral-600 mt-1 leading-normal">
                    Applied when recipient is outside <strong>{company.state}</strong> (e.g. Gujarat, Delhi, UP).
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Place of Supply Note</label>
                <input
                  type="text"
                  value={placeOfSupply}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-neutral-300 rounded-md font-medium"
                />
              </div>

              <div className="p-2.5 rounded bg-white border border-neutral-200 text-[11px] text-neutral-600">
                <span className="font-semibold text-neutral-800">Selected Tax Mechanism: </span>
                {isInterstate ? (
                  <strong className="text-purple-700">IGST 18% Integrated Goods & Service Tax</strong>
                ) : (
                  <strong className="text-blue-700">CGST 9% (Central) + SGST 9% (State)</strong>
                )}
              </div>
            </div>
          </div>

          {/* Line Items Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-neutral-900">
                Invoice Line Items & Services
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-md transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item Row</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-neutral-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-neutral-100 text-neutral-700 font-semibold border-b border-neutral-200">
                    <th className="py-2.5 px-3 w-8">#</th>
                    <th className="py-2.5 px-3">Description of Goods / Services</th>
                    <th className="py-2.5 px-2 w-20">HSN/SAC</th>
                    <th className="py-2.5 px-2 w-16 text-right">Qty</th>
                    <th className="py-2.5 px-2 w-18">Unit</th>
                    <th className="py-2.5 px-2 w-24 text-right">Rate (₹)</th>
                    <th className="py-2.5 px-2 w-20 text-right">Disc (₹)</th>
                    <th className="py-2.5 px-2 w-20 text-center">GST Slab</th>
                    <th className="py-2.5 px-3 w-28 text-right">Taxable (₹)</th>
                    <th className="py-2.5 px-3 w-24 text-right">GST (₹)</th>
                    <th className="py-2.5 px-3 w-28 text-right font-bold">Total (₹)</th>
                    <th className="py-2.5 px-2 w-10 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {items.map((item, idx) => {
                    const rawAmount = item.quantity * item.rate;
                    const discountAmt = item.discount || 0;
                    const taxable = Math.max(0, rawAmount - discountAmt);
                    const taxAmt = Number(((taxable * item.gstRate) / 100).toFixed(2));
                    const lineTotal = taxable + taxAmt;

                    return (
                      <tr key={item.id} className="hover:bg-neutral-50/50">
                        <td className="py-2 px-3 text-neutral-400 font-mono text-center">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            required
                            placeholder="e.g. Hoarding display rental / Printing flex"
                            value={item.description}
                            onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                            className="w-full px-2 py-1 border border-neutral-300 rounded font-medium focus:outline-hidden"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={item.hsnSac}
                            onChange={(e) => handleItemChange(idx, 'hsnSac', e.target.value)}
                            className="w-full px-2 py-1 border border-neutral-300 rounded font-mono text-center focus:outline-hidden"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-right font-mono focus:outline-hidden"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={item.unit}
                            onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                            className="w-full px-1.5 py-1 border border-neutral-300 rounded text-xs focus:outline-hidden"
                          >
                            <option value="Month">Month</option>
                            <option value="Sq.Ft">Sq.Ft</option>
                            <option value="Units">Units</option>
                            <option value="Sheets">Sheets</option>
                            <option value="Slots">Slots</option>
                            <option value="Days">Days</option>
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            value={item.rate}
                            onChange={(e) => handleItemChange(idx, 'rate', Number(e.target.value))}
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-right font-mono focus:outline-hidden"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            value={item.discount}
                            onChange={(e) => handleItemChange(idx, 'discount', Number(e.target.value))}
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-right font-mono focus:outline-hidden"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <select
                            value={item.gstRate}
                            onChange={(e) => handleItemChange(idx, 'gstRate', Number(e.target.value))}
                            className="w-full px-1.5 py-1 border border-neutral-300 rounded text-xs font-semibold focus:outline-hidden"
                          >
                            <option value="0">0%</option>
                            <option value="5">5%</option>
                            <option value="12">12%</option>
                            <option value="18">18% (Std)</option>
                            <option value="28">28%</option>
                          </select>
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-neutral-800">
                          {formatINR(taxable)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-neutral-600">
                          {formatINR(taxAmt)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-neutral-900">
                          {formatINR(lineTotal)}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="text-neutral-400 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Totals & Terms Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
            <div className="md:col-span-7 space-y-3">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Invoice Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-hidden"
                />
              </div>

              <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <div className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider mb-1">
                  Amount Chargeable (In Words)
                </div>
                <div className="font-bold text-neutral-900 italic text-xs">
                  {liveCalculation.amountInWords}
                </div>
              </div>
            </div>

            {/* Calculations Box */}
            <div className="md:col-span-5 border border-neutral-300 rounded-xl p-4 bg-neutral-50/70 space-y-2.5">
              <div className="flex justify-between items-center text-neutral-700">
                <span>Taxable Amount (Subtotal):</span>
                <span className="font-mono tabular-nums font-semibold">{formatINR(liveCalculation.subTotal)}</span>
              </div>

              {isInterstate ? (
                <div className="flex justify-between items-center text-purple-900 font-medium">
                  <span>Integrated GST (IGST):</span>
                  <span className="font-mono tabular-nums">{formatINR(liveCalculation.totalIgst)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center text-blue-900 font-medium">
                    <span>Central GST (CGST):</span>
                    <span className="font-mono tabular-nums">{formatINR(liveCalculation.totalCgst)}</span>
                  </div>
                  <div className="flex justify-between items-center text-blue-900 font-medium">
                    <span>State GST (SGST):</span>
                    <span className="font-mono tabular-nums">{formatINR(liveCalculation.totalSgst)}</span>
                  </div>
                </>
              )}

              {liveCalculation.roundOff !== 0 && (
                <div className="flex justify-between items-center text-neutral-500 text-[11px]">
                  <span>Round Off:</span>
                  <span className="font-mono tabular-nums">{liveCalculation.roundOff}</span>
                </div>
              )}

              <div className="pt-2 border-t-2 border-neutral-900 flex justify-between items-center font-bold text-base text-neutral-900">
                <span>Invoice Total:</span>
                <span className="font-mono tabular-nums">{formatINR(liveCalculation.grandTotal)}</span>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveInvoice(false)}
                  className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-md hover:bg-white cursor-pointer"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveInvoice(true)}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-neutral-900 text-white rounded-md hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Save & Preview Letterhead</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Letterhead Modal */}
      {selectedInvoiceForPrint && (
        <LetterheadInvoiceModal
          invoice={selectedInvoiceForPrint}
          onClose={() => setSelectedInvoiceForPrint(null)}
        />
      )}
    </div>
  );
};
