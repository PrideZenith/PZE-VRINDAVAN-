import React from 'react';
import { useBiz } from '../context/BizContext';
import { formatINR, getMonthName } from '../utils/calculations';
import {
  Building2,
  Calendar,
  FileText,
  Layers,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Clock,
  Printer,
  Package,
} from 'lucide-react';

interface DashboardViewProps {
  onNavigate: (tab: 'dashboard' | 'payroll' | 'invoices' | 'hierarchy' | 'settings') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const {
    company,
    employees,
    attendance,
    invoices,
    parties,
    salarySlips,
    selectedMonth,
    selectedYear,
    setSelectedMonth,
  } = useBiz();

  // Calculate aggregates
  let totalSites = 0;
  let totalMediaUnits = 0;
  let totalAssignedParties = 0;
  let totalStockItems = 0;
  const lowStockAlerts: {
    siteName: string;
    mediaName: string;
    partyName: string;
    stock: number;
    unit: string;
  }[] = [];

  parties.forEach((p) => {
    p.sites.forEach((s) => {
      totalSites += 1;
      s.mediaUnits.forEach((m) => {
        totalMediaUnits += 1;
        m.multiParties.forEach((a) => {
          totalAssignedParties += 1;
          totalStockItems += a.currentStock;
          if (a.currentStock <= 2) {
            lowStockAlerts.push({
              siteName: s.name,
              mediaName: m.name,
              partyName: a.partyName,
              stock: a.currentStock,
              unit: a.unit,
            });
          }
        });
      });
    });
  });

  const totalGrossPayroll = salarySlips.reduce((acc, s) => acc + s.grossSalary, 0);
  const totalPTDeducted = salarySlips.reduce((acc, s) => acc + s.ptDeduction, 0);
  const totalNetPayroll = salarySlips.reduce((acc, s) => acc + s.netSalary, 0);

  const totalInvoiced = invoices.reduce((acc, i) => acc + i.grandTotal, 0);
  const totalGSTTax = invoices.reduce((acc, i) => acc + i.totalTax, 0);
  const totalReceived = invoices.reduce((acc, i) => acc + i.paymentReceived, 0);
  const totalDue = invoices.reduce((acc, i) => acc + i.balanceDue, 0);

  const isFeb = selectedMonth === 2;

  return (
    <div className="space-y-6">
      {/* Welcome & Company Header Banner */}
      <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">
                {company.name || 'PZE ERP Workspace'}
              </h1>
              {(company.city || company.state) && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700 font-medium">
                  HQ: {[company.city, company.state].filter(Boolean).join(', ')}
                </span>
              )}
              {!company.name && (
                <button
                  onClick={() => onNavigate('settings')}
                  className="text-xs px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 font-semibold hover:bg-amber-200 transition-colors cursor-pointer"
                >
                  Configure Company Letterhead ➔
                </button>
              )}
            </div>
            <p className="text-xs text-neutral-500 font-medium">
              Operations, Multi-Party Media Inventory, Attendance-Based Payroll with Statutory PT, & GST Letterhead Invoicing
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('invoices')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Create GST Invoice</span>
            </button>
            <button
              onClick={() => onNavigate('payroll')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-neutral-300 rounded-lg text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Attendance & Payroll</span>
            </button>
          </div>
        </div>
      </div>

      {/* Statutory PT Highlight Banner */}
      <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
        isFeb ? 'bg-amber-50/80 border-amber-300' : 'bg-blue-50/80 border-blue-200'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg shrink-0 ${isFeb ? 'bg-amber-200 text-amber-900' : 'bg-blue-200 text-blue-900'}`}>
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-neutral-600">
              Current Active Payroll Period: <span className="text-neutral-900">{getMonthName(selectedMonth)} {selectedYear}</span>
            </div>
            <div className="text-xs text-neutral-800 font-medium mt-0.5">
              {isFeb ? (
                <span>
                  <strong>February PT Rule Active:</strong> Gross &gt; ₹10,000 cuts <strong className="text-amber-900">₹300 PT</strong> | &gt; ₹7,500 cuts <strong className="text-amber-900">₹175 PT</strong>
                </span>
              ) : (
                <span>
                  <strong>Regular Month PT Rule Active:</strong> Gross &gt; ₹10,000 cuts <strong className="text-blue-900">₹200 PT</strong> | &gt; ₹7,500 cuts <strong className="text-blue-900">₹175 PT</strong>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setSelectedMonth(isFeb ? 3 : 2);
              onNavigate('payroll');
            }}
            className="px-3 py-1 text-xs font-semibold rounded-md bg-white border border-neutral-300 text-neutral-800 hover:bg-neutral-50 cursor-pointer shadow-2xs"
          >
            {isFeb ? 'Switch to Regular Month (₹200 PT)' : 'Test February Month (₹300 PT)'}
          </button>
        </div>
      </div>

      {/* High-Density KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div 
          onClick={() => onNavigate('hierarchy')}
          className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs hover:border-neutral-300 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-xs font-medium">Sites & Media Units</span>
            <Layers className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="text-2xl font-bold text-neutral-900 font-mono">
            {totalSites} Sites · {totalMediaUnits} Media
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 flex items-center justify-between">
            <span>{parties.length} Main Parties</span>
            <span className="text-blue-600 font-semibold flex items-center">
              Explore <ArrowRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>

        {/* Metric 2 */}
        <div 
          onClick={() => onNavigate('hierarchy')}
          className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs hover:border-neutral-300 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-xs font-medium">Multi-Party Stock</span>
            <Package className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="text-2xl font-bold text-neutral-900 font-mono">
            {totalStockItems} <span className="text-xs font-normal text-neutral-500 font-sans">Units On-Site</span>
          </div>
          <div className="text-[11px] mt-1 flex items-center justify-between">
            <span className="text-neutral-500">{totalAssignedParties} Party Allocations</span>
            {lowStockAlerts.length > 0 ? (
              <span className="text-rose-600 font-semibold">{lowStockAlerts.length} Low Alerts</span>
            ) : (
              <span className="text-emerald-600 font-semibold">Stock Healthy</span>
            )}
          </div>
        </div>

        {/* Metric 3 */}
        <div 
          onClick={() => onNavigate('payroll')}
          className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs hover:border-neutral-300 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-xs font-medium">{getMonthName(selectedMonth)} Payroll & PT</span>
            <Calendar className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="text-2xl font-bold text-neutral-900 font-mono tabular-nums">
            {formatINR(totalNetPayroll)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 flex items-center justify-between">
            <span>PT Cut: <strong className="text-amber-900">{formatINR(totalPTDeducted)}</strong></span>
            <span className="text-blue-600 font-semibold flex items-center">
              Payslips <ArrowRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>

        {/* Metric 4 */}
        <div 
          onClick={() => onNavigate('invoices')}
          className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs hover:border-neutral-300 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-xs font-medium">GST Invoiced & Dues</span>
            <FileText className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="text-2xl font-bold text-neutral-900 font-mono tabular-nums">
            {formatINR(totalInvoiced)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 flex items-center justify-between">
            <span>Due: <strong className="text-rose-600">{formatINR(totalDue)}</strong></span>
            <span className="text-blue-600 font-semibold flex items-center">
              Invoices <ArrowRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>
      </div>

      {/* Two Column Operational Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Multi-Party Media Stock Overview across Sites */}
        <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-neutral-600" />
              <h3 className="text-sm font-bold text-neutral-900">
                Site & Media Multi-Party Stock Levels
              </h3>
            </div>
            <button
              onClick={() => onNavigate('hierarchy')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Manage All
            </button>
          </div>

          <div className="space-y-3">
            {totalAssignedParties === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 rounded-lg">
                No multi-party stock allocations yet. Open{' '}
                <button
                  onClick={() => onNavigate('hierarchy')}
                  className="text-blue-600 font-semibold hover:underline cursor-pointer"
                >
                  Parties & Sites
                </button>{' '}
                to add parties, sites, media units, and opening quantities.
              </div>
            ) : (
              parties.map((p) =>
                p.sites.map((s) =>
                  s.mediaUnits.map((m) =>
                    m.multiParties.map((a) => {
                      const isLow = a.currentStock <= 2;
                      return (
                        <div
                          key={a.id}
                          className="p-3 rounded-lg border border-neutral-200 bg-neutral-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="font-bold text-neutral-900">{a.partyName}</div>
                            <div className="text-[11px] text-neutral-500">
                              Site: <strong>{s.name}</strong> · Media: <strong>{m.name}</strong>
                            </div>
                            <div className="text-[10px] text-neutral-400 font-mono">
                              Opening: {a.openingQuantity} {a.unit}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 self-end sm:self-center">
                            <div className="text-right">
                              <span className="text-[10px] text-neutral-500 block">Current Stock</span>
                              <span className={`font-mono font-bold text-sm ${isLow ? 'text-rose-700' : 'text-emerald-700'}`}>
                                {a.currentStock} {a.unit}
                              </span>
                            </div>
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                              isLow ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {isLow ? 'Low' : 'OK'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )
                )
              )
            )}
          </div>
        </div>

        {/* Right Column: Recent GST Invoices & Letterhead Generation */}
        <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-neutral-600" />
              <h3 className="text-sm font-bold text-neutral-900">
                Recent GST Invoices (Letterhead Print Ready)
              </h3>
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              View Invoices
            </button>
          </div>

          <div className="space-y-3">
            {invoices.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 rounded-lg">
                No GST invoices generated yet. Click{' '}
                <button
                  onClick={() => onNavigate('invoices')}
                  className="text-blue-600 font-semibold hover:underline cursor-pointer"
                >
                  Create GST Invoice
                </button>{' '}
                to create your first letterhead bill.
              </div>
            ) : (
              invoices.slice(0, 5).map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-lg border border-neutral-200 bg-neutral-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-neutral-900">{inv.invoiceNo}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                        inv.isInterstate ? 'bg-purple-100 text-purple-900' : 'bg-blue-100 text-blue-900'
                      }`}>
                        {inv.isInterstate ? 'Interstate (IGST)' : 'Intrastate (CGST+SGST)'}
                      </span>
                    </div>
                    <div className="text-neutral-700 font-medium mt-0.5">{inv.partyName}</div>
                    <div className="text-[10px] text-neutral-500 font-mono">Date: {inv.invoiceDate}</div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="text-right">
                      <div className="font-mono font-bold text-sm text-neutral-900">
                        {formatINR(inv.grandTotal)}
                      </div>
                      <div className="text-[10px] text-neutral-500">
                        Tax: {formatINR(inv.totalTax)}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                      inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
