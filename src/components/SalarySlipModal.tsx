import React from 'react';
import { SalarySlip } from '../types';
import { useBiz } from '../context/BizContext';
import { formatINR } from '../utils/calculations';
import { Printer, X, Award, CheckCircle } from 'lucide-react';

interface SalarySlipModalProps {
  slip: SalarySlip | null;
  onClose: () => void;
}

export const SalarySlipModal: React.FC<SalarySlipModalProps> = ({ slip, onClose }) => {
  const { company } = useBiz();

  if (!slip) return null;

  const handlePrint = () => {
    window.print();
  };

  const isFeb = slip.month === 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto no-print">
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl overflow-hidden my-auto max-h-[95vh] flex flex-col">
        {/* Modal Toolbar */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-neutral-900 text-white shrink-0 no-print">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-wide">
              Payslip: {slip.employeeName} ({slip.monthName} {slip.year})
            </span>
            <span className={`text-xs px-2.5 py-0.5 rounded font-medium ${
              isFeb ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-blue-950 text-blue-300 border border-blue-800'
            }`}>
              {isFeb ? 'February Special PT Slab Applied' : 'Standard PT Slab Applied'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-neutral-900 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Payslip on Company Letterhead */}
        <div className="overflow-y-auto p-6 sm:p-10 bg-neutral-100/70 flex justify-center">
          <div className="print-sheet w-full max-w-[720px] bg-white p-8 sm:p-10 shadow-md border border-neutral-200 text-neutral-900 rounded-sm">
            {/* Company Letterhead Top */}
            <div className="border-b-2 border-neutral-900 pb-4 mb-5 text-center sm:text-left flex flex-col sm:flex-row justify-between items-center gap-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-neutral-900 uppercase">
                  {company.name || 'Company Name'}
                </h1>
                {(company.address || company.city || company.state || company.pincode) && (
                  <p className="text-xs text-neutral-600">
                    {[company.address, company.city, company.state].filter(Boolean).join(', ')}
                    {company.pincode ? ` - ${company.pincode}` : ''}
                  </p>
                )}
                <div className="text-xs text-neutral-500 font-mono pt-0.5">
                  GSTIN: {company.gstin || 'Not Set'} | PAN: {company.pan || 'Not Set'}
                </div>
              </div>
              <div className="text-right sm:self-center bg-neutral-50 border border-neutral-200 px-3 py-2 rounded">
                <div className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">
                  Salary Slip Period
                </div>
                <div className="text-sm font-bold text-neutral-900 uppercase">
                  {slip.monthName} {slip.year}
                </div>
              </div>
            </div>

            {/* Employee Information Card */}
            <div className="border border-neutral-200 rounded p-4 mb-5 bg-neutral-50/50 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
                <div>
                  <span className="text-neutral-500 block">Employee Code:</span>
                  <strong className="text-neutral-900 font-mono">{slip.employeeCode}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Employee Name:</span>
                  <strong className="text-neutral-900">{slip.employeeName}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Designation:</span>
                  <strong className="text-neutral-900">{slip.designation}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Department:</span>
                  <strong className="text-neutral-900">{slip.department}</strong>
                </div>

                <div>
                  <span className="text-neutral-500 block">Bank Account:</span>
                  <strong className="text-neutral-900 font-mono">{slip.bankAccount}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Bank IFSC:</span>
                  <strong className="text-neutral-900 font-mono">{slip.ifsc}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">PAN Number:</span>
                  <strong className="text-neutral-900 font-mono">{slip.pan}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Payment Status:</span>
                  <span className="inline-block font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    {slip.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Attendance Summary Strip */}
            <div className="border border-neutral-200 rounded p-3 mb-5 bg-white text-xs">
              <div className="text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-2">
                Attendance & Working Days Analysis ({slip.totalDaysInMonth} Days in {slip.monthName})
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                <div className="p-2 bg-neutral-50 rounded border border-neutral-100">
                  <div className="text-neutral-500 text-[10px]">Total Days</div>
                  <div className="font-mono font-bold text-sm text-neutral-900">{slip.totalDaysInMonth}</div>
                </div>
                <div className="p-2 bg-emerald-50/60 rounded border border-emerald-100">
                  <div className="text-emerald-700 text-[10px]">Present (P)</div>
                  <div className="font-mono font-bold text-sm text-emerald-800">{slip.presentDays}</div>
                </div>
                <div className="p-2 bg-amber-50/60 rounded border border-amber-100">
                  <div className="text-amber-700 text-[10px]">Half Day (0.5)</div>
                  <div className="font-mono font-bold text-sm text-amber-800">{slip.halfDays}</div>
                </div>
                <div className="p-2 bg-rose-50/60 rounded border border-rose-100">
                  <div className="text-rose-700 text-[10px]">Absent (A)</div>
                  <div className="font-mono font-bold text-sm text-rose-800">{slip.absentDays}</div>
                </div>
                <div className="p-2 bg-blue-50/60 rounded border border-blue-100">
                  <div className="text-blue-700 text-[10px]">Paid Leave + WO</div>
                  <div className="font-mono font-bold text-sm text-blue-800">{slip.paidLeaves + slip.weekOffs}</div>
                </div>
                <div className="p-2 bg-neutral-900 text-white rounded">
                  <div className="text-neutral-300 text-[10px]">Payable Days</div>
                  <div className="font-mono font-bold text-sm">{slip.payableDays}</div>
                </div>
              </div>
            </div>

            {/* Earnings vs Deductions Table */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5 text-xs">
              {/* Earnings Table */}
              <div className="border border-neutral-200 rounded overflow-hidden">
                <div className="bg-neutral-100 px-3.5 py-2 font-bold text-neutral-800 border-b border-neutral-200 uppercase text-[11px]">
                  Earnings Breakdown
                </div>
                <div className="p-3.5 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-600">Base Salary (Full Month):</span>
                    <span className="font-mono tabular-nums">{formatINR(slip.baseSalary)}</span>
                  </div>
                  <div className="flex justify-between items-center text-neutral-900 font-medium">
                    <span>Earned Basic ({slip.payableDays}/{slip.totalDaysInMonth} days):</span>
                    <span className="font-mono tabular-nums">{formatINR(slip.earnedBasic)}</span>
                  </div>
                  {slip.earnedAllowances > 0 && (
                    <div className="flex justify-between items-center text-neutral-900">
                      <span>Allowances (Prorated):</span>
                      <span className="font-mono tabular-nums">{formatINR(slip.earnedAllowances)}</span>
                    </div>
                  )}
                  {slip.overtimePay > 0 && (
                    <div className="flex justify-between items-center text-emerald-700 font-medium">
                      <span>Overtime Compensation:</span>
                      <span className="font-mono tabular-nums">+{formatINR(slip.overtimePay)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-neutral-200 flex justify-between items-center font-bold text-neutral-900">
                    <span>Gross Earned Salary (A):</span>
                    <span className="font-mono tabular-nums">{formatINR(slip.grossSalary)}</span>
                  </div>
                </div>
              </div>

              {/* Deductions Table */}
              <div className="border border-neutral-200 rounded overflow-hidden">
                <div className="bg-neutral-100 px-3.5 py-2 font-bold text-neutral-800 border-b border-neutral-200 uppercase text-[11px]">
                  Deductions Breakdown
                </div>
                <div className="p-3.5 space-y-2.5">
                  {/* Professional Tax Highlight */}
                  <div className="p-2.5 rounded bg-amber-50 border border-amber-200 space-y-1">
                    <div className="flex justify-between items-center font-bold text-amber-900">
                      <span>Professional Tax (PT):</span>
                      <span className="font-mono tabular-nums text-sm">
                        {formatINR(slip.ptDeduction)}
                      </span>
                    </div>
                    <div className="text-[10px] text-amber-800 leading-tight">
                      Statutory Rule: <strong>{slip.ptRuleApplied}</strong>
                    </div>
                  </div>

                  {slip.otherDeductions > 0 && (
                    <div className="flex justify-between items-center text-neutral-700">
                      <span>Advance / Other Deductions:</span>
                      <span className="font-mono tabular-nums">{formatINR(slip.otherDeductions)}</span>
                    </div>
                  )}

                  <div className="pt-4 border-t border-neutral-200 flex justify-between items-center font-bold text-neutral-900">
                    <span>Total Deductions (B):</span>
                    <span className="font-mono tabular-nums text-rose-700">
                      {formatINR(slip.ptDeduction + slip.otherDeductions)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Net Salary Payable Box */}
            <div className="border-2 border-neutral-900 rounded p-4 mb-6 bg-neutral-900 text-white flex flex-col sm:flex-row justify-between items-center gap-2">
              <div>
                <div className="text-xs text-neutral-300 uppercase tracking-wider font-semibold">
                  Net Disbursable Salary (Gross A - Deductions B)
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">
                  Credited to Bank Account: {slip.bankAccount}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold font-mono tabular-nums">
                  {formatINR(slip.netSalary)}
                </div>
              </div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-8 pt-6 border-t border-neutral-200 text-xs">
              <div className="text-center">
                <div className="h-10"></div>
                <div className="border-t border-neutral-300 pt-1 font-semibold text-neutral-700">
                  Employee Signature / Acceptance
                </div>
              </div>
              <div className="text-center">
                <div className="h-10 flex items-center justify-center text-neutral-400 font-serif italic text-xs">
                  {company.name || 'PZE ERP'} Authorized
                </div>
                <div className="border-t border-neutral-300 pt-1 font-semibold text-neutral-900">
                  {company.authorizedSignatory || 'Authorized Signatory'}{company.designation ? ` (${company.designation})` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
