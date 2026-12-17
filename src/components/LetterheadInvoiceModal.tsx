import React from 'react';
import { Invoice } from '../types';
import { useBiz } from '../context/BizContext';
import { formatINR } from '../utils/calculations';
import { Printer, X, Download, CheckCircle2, Building, ShieldCheck } from 'lucide-react';

interface LetterheadInvoiceModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export const LetterheadInvoiceModal: React.FC<LetterheadInvoiceModalProps> = ({ invoice, onClose }) => {
  const { company } = useBiz();

  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto no-print">
      {/* Modal Container */}
      <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden my-auto max-h-[95vh] flex flex-col">
        {/* Modal Toolbar (hidden during print) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-neutral-900 text-white shrink-0 no-print">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-wide">
              Tax Invoice Preview: {invoice.invoiceNo}
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
              {invoice.isInterstate ? 'Interstate (IGST)' : 'Intrastate (CGST + SGST)'}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded font-medium ${
              invoice.status === 'Paid' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
            }`}>
              {invoice.status.toUpperCase()}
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
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Letterhead Content Area */}
        <div className="overflow-y-auto p-6 sm:p-10 bg-neutral-100/70 flex justify-center">
          {/* A4 Letterhead Sheet */}
          <div 
            id="printable-letterhead-sheet"
            className="print-sheet w-full max-w-[800px] bg-white p-8 sm:p-12 shadow-md border border-neutral-200 text-neutral-900 rounded-sm"
          >
            {/* Top Letterhead Header */}
            <div className="border-b-2 border-neutral-900 pb-5 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 max-w-lg">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded bg-neutral-900 text-white font-extrabold flex items-center justify-center text-base tracking-wider shrink-0">
                      {(company.name?.trim()[0] || 'P').toUpperCase()}
                    </div>
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-neutral-900 uppercase">
                      {company.name || 'Company Name'}
                    </h1>
                  </div>
                  {company.tagline && (
                    <p className="text-xs text-neutral-600 font-medium tracking-wide">
                      {company.tagline}
                    </p>
                  )}
                  {(company.address || company.city || company.state || company.pincode) && (
                    <p className="text-xs text-neutral-600 leading-relaxed pt-1">
                      {[company.address, company.city, company.state].filter(Boolean).join(', ')}
                      {company.pincode ? ` - ${company.pincode}` : ''}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 pt-0.5">
                    {company.phone && <span>Phone: <strong className="text-neutral-800">{company.phone}</strong></span>}
                    {company.phone && company.email && <span>·</span>}
                    {company.email && <span>Email: <strong className="text-neutral-800">{company.email}</strong></span>}
                    {company.website && (
                      <>
                        {(company.phone || company.email) && <span>·</span>}
                        <span>Web: <strong className="text-neutral-800">{company.website}</strong></span>
                      </>
                    )}
                  </div>
                </div>

                {/* Company Statutory Tax IDs Box */}
                <div className="text-right sm:self-start bg-neutral-50 p-3 rounded border border-neutral-200 min-w-[220px]">
                  <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                    Statutory Details
                  </div>
                  <div className="text-xs font-mono tabular-nums space-y-0.5">
                    <div>GSTIN: <strong className="text-neutral-900">{company.gstin || 'Not Set'}</strong></div>
                    <div>PAN: <strong className="text-neutral-900">{company.pan || 'Not Set'}</strong></div>
                    {company.cin && <div>CIN: <span className="text-neutral-700">{company.cin}</span></div>}
                    <div>
                      State: <strong className="text-neutral-900">{company.state || 'Maharashtra'}{company.stateCode ? ` (Code: ${company.stateCode})` : ''}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Title Banner */}
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3 mb-6">
              <div>
                <h2 className="text-lg font-bold uppercase tracking-wider text-neutral-900">
                  Tax Invoice
                </h2>
                <div className="text-xs text-neutral-500">
                  Original for Recipient / As per Section 31 of CGST Act, 2017
                </div>
              </div>
              <div className="text-right">
                <span className={`inline-block px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded ${
                  invoice.isInterstate ? 'bg-purple-100 text-purple-900' : 'bg-blue-100 text-blue-900'
                }`}>
                  {invoice.isInterstate ? 'Inter-State Supply (IGST)' : 'Intra-State Supply (CGST + SGST)'}
                </span>
              </div>
            </div>

            {/* Invoice Meta & Billed Party Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6 text-xs">
              {/* Left Column: Bill To */}
              <div className="border border-neutral-200 rounded p-4 bg-neutral-50/50">
                <div className="text-neutral-500 uppercase font-bold tracking-wider text-[11px] mb-1.5">
                  Billed To (Client / Recipient)
                </div>
                <div className="text-sm font-bold text-neutral-900 mb-1">
                  {invoice.partyName}
                </div>
                <div className="text-neutral-600 leading-relaxed space-y-0.5">
                  <div>{invoice.partyAddress}</div>
                  <div>{invoice.partyCity}, {invoice.partyState}</div>
                  <div className="pt-1.5 font-mono">
                    <span className="font-semibold text-neutral-800">GSTIN / UIN:</span> {invoice.partyGstin || 'Unregistered'}
                  </div>
                  {invoice.partyPan && (
                    <div className="font-mono">
                      <span className="font-semibold text-neutral-800">PAN:</span> {invoice.partyPan}
                    </div>
                  )}
                  <div>
                    <span className="font-semibold text-neutral-800">Place of Supply:</span> {invoice.placeOfSupply}
                  </div>
                </div>
              </div>

              {/* Right Column: Invoice Details */}
              <div className="border border-neutral-200 rounded p-4 bg-neutral-50/50">
                <div className="text-neutral-500 uppercase font-bold tracking-wider text-[11px] mb-1.5">
                  Invoice Identifiers
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center py-0.5 border-b border-neutral-200/60">
                    <span className="text-neutral-600 font-medium">Invoice Number:</span>
                    <strong className="text-neutral-900 font-mono text-sm">{invoice.invoiceNo}</strong>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b border-neutral-200/60">
                    <span className="text-neutral-600 font-medium">Invoice Date:</span>
                    <strong className="text-neutral-900">{invoice.invoiceDate}</strong>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b border-neutral-200/60">
                    <span className="text-neutral-600 font-medium">Payment Due Date:</span>
                    <strong className="text-neutral-900">{invoice.dueDate}</strong>
                  </div>
                  {invoice.poNumber && (
                    <div className="flex justify-between items-center py-0.5 border-b border-neutral-200/60">
                      <span className="text-neutral-600 font-medium">P.O. / Work Order Ref:</span>
                      <strong className="text-neutral-800 font-mono">{invoice.poNumber}</strong>
                    </div>
                  )}
                  <div className="flex justify-between items-center py-0.5">
                    <span className="text-neutral-600 font-medium">Tax Calculation Mode:</span>
                    <span className="text-neutral-900 font-medium">
                      {invoice.isInterstate ? 'IGST 100%' : 'CGST 50% + SGST 50%'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto mb-6">
              <table className="w-full text-left text-xs border border-neutral-200">
                <thead>
                  <tr className="bg-neutral-900 text-white font-semibold">
                    <th className="py-2.5 px-3 border-r border-neutral-800 w-8 text-center">#</th>
                    <th className="py-2.5 px-3 border-r border-neutral-800">Description of Goods / Services</th>
                    <th className="py-2.5 px-2.5 border-r border-neutral-800 text-center w-16">HSN/SAC</th>
                    <th className="py-2.5 px-2.5 border-r border-neutral-800 text-right w-12">Qty</th>
                    <th className="py-2.5 px-2.5 border-r border-neutral-800 text-right w-20">Rate (₹)</th>
                    <th className="py-2.5 px-2.5 border-r border-neutral-800 text-right w-20">Taxable (₹)</th>
                    {invoice.isInterstate ? (
                      <>
                        <th className="py-2.5 px-2 border-r border-neutral-800 text-center w-12">IGST%</th>
                        <th className="py-2.5 px-2.5 border-r border-neutral-800 text-right w-20">IGST (₹)</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2.5 px-2 border-r border-neutral-800 text-center w-12">CGST%</th>
                        <th className="py-2.5 px-2.5 border-r border-neutral-800 text-right w-16">CGST (₹)</th>
                        <th className="py-2.5 px-2 border-r border-neutral-800 text-center w-12">SGST%</th>
                        <th className="py-2.5 px-2.5 border-r border-neutral-800 text-right w-16">SGST (₹)</th>
                      </>
                    )}
                    <th className="py-2.5 px-3 text-right w-24">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {invoice.items.map((item, idx) => (
                    <tr key={item.id || idx} className="hover:bg-neutral-50/50">
                      <td className="py-2.5 px-3 text-center border-r border-neutral-200 font-mono text-neutral-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 border-r border-neutral-200 font-medium text-neutral-900">
                        <div>{item.description}</div>
                      </td>
                      <td className="py-2.5 px-2.5 text-center border-r border-neutral-200 font-mono text-neutral-600">
                        {item.hsnSac || '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right border-r border-neutral-200 font-mono tabular-nums">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-2.5 px-2.5 text-right border-r border-neutral-200 font-mono tabular-nums">
                        {item.rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-2.5 text-right border-r border-neutral-200 font-mono tabular-nums font-semibold">
                        {item.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      {invoice.isInterstate ? (
                        <>
                          <td className="py-2.5 px-2 text-center border-r border-neutral-200 font-mono">
                            {item.gstRate}%
                          </td>
                          <td className="py-2.5 px-2.5 text-right border-r border-neutral-200 font-mono tabular-nums text-neutral-700">
                            {item.igstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-2.5 px-2 text-center border-r border-neutral-200 font-mono">
                            {item.gstRate / 2}%
                          </td>
                          <td className="py-2.5 px-2.5 text-right border-r border-neutral-200 font-mono tabular-nums text-neutral-700">
                            {item.cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-2 text-center border-r border-neutral-200 font-mono">
                            {item.gstRate / 2}%
                          </td>
                          <td className="py-2.5 px-2.5 text-right border-r border-neutral-200 font-mono tabular-nums text-neutral-700">
                            {item.sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </>
                      )}
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-neutral-900">
                        {item.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Calculations & Summary Section */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 mb-6">
              {/* Left Column (7 cols): Words & Bank Details */}
              <div className="sm:col-span-7 space-y-4">
                {/* Amount in words */}
                <div className="bg-neutral-50 p-3 rounded border border-neutral-200 text-xs">
                  <div className="text-neutral-500 font-semibold uppercase text-[10px] tracking-wider mb-1">
                    Invoice Amount in Words
                  </div>
                  <div className="font-bold text-neutral-900 italic">
                    {invoice.amountInWords}
                  </div>
                </div>

                {/* Bank Details for NEFT/RTGS */}
                <div className="bg-neutral-50 p-3 rounded border border-neutral-200 text-xs">
                  <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-neutral-200">
                    <span className="font-bold text-neutral-800 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-neutral-600" />
                      Bank Account Details for Direct Remittance
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono">IMPS / NEFT / RTGS</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px]">
                    <div>
                      <span className="text-neutral-500">Bank Name:</span> <strong>{company.bankName}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-500">Account No:</span> <strong>{company.accountNo}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-500">Account Holder:</span> <strong>{company.accountHolder}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-500">IFSC Code:</span> <strong>{company.ifsc}</strong>
                    </div>
                    <div className="col-span-2">
                      <span className="text-neutral-500">Branch:</span> {company.branch}
                      {company.upiId && <span className="ml-3 text-neutral-500">UPI: <strong className="text-neutral-800">{company.upiId}</strong></span>}
                    </div>
                  </div>
                </div>

                {/* Terms and Conditions */}
                <div className="text-[11px] text-neutral-500 space-y-1">
                  <div className="font-semibold text-neutral-700 uppercase text-[10px]">Terms & Conditions:</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {company.terms.map((term, i) => (
                      <li key={i}>{term}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right Column (5 cols): Calculation Box */}
              <div className="sm:col-span-5">
                <div className="border border-neutral-300 rounded overflow-hidden text-xs bg-white">
                  <div className="bg-neutral-100 px-4 py-2 font-bold text-neutral-800 border-b border-neutral-200 uppercase text-[11px] tracking-wider">
                    Tax & Total Calculation
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center text-neutral-700">
                      <span>Total Taxable Subtotal:</span>
                      <span className="font-mono tabular-nums font-medium">
                        {formatINR(invoice.subTotal)}
                      </span>
                    </div>

                    {invoice.isInterstate ? (
                      <div className="flex justify-between items-center text-neutral-700">
                        <span>Integrated GST (IGST 18%):</span>
                        <span className="font-mono tabular-nums font-medium">
                          {formatINR(invoice.totalIgst)}
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between items-center text-neutral-700">
                          <span>Central GST (CGST 9%):</span>
                          <span className="font-mono tabular-nums font-medium">
                            {formatINR(invoice.totalCgst)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-neutral-700">
                          <span>State GST (SGST 9%):</span>
                          <span className="font-mono tabular-nums font-medium">
                            {formatINR(invoice.totalSgst)}
                          </span>
                        </div>
                      </>
                    )}

                    <div className="flex justify-between items-center text-neutral-600 text-[11px] pt-1 border-t border-neutral-100">
                      <span>Total GST Amount:</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(invoice.totalTax)}
                      </span>
                    </div>

                    {invoice.roundOff !== 0 && (
                      <div className="flex justify-between items-center text-neutral-500 text-[11px]">
                        <span>Round Off:</span>
                        <span className="font-mono tabular-nums">
                          {invoice.roundOff > 0 ? `+${invoice.roundOff}` : invoice.roundOff}
                        </span>
                      </div>
                    )}

                    <div className="pt-2 border-t-2 border-neutral-900 flex justify-between items-baseline font-bold text-neutral-900 text-sm">
                      <span>Grand Total (INR):</span>
                      <span className="font-mono tabular-nums text-base">
                        {formatINR(invoice.grandTotal)}
                      </span>
                    </div>

                    {invoice.paymentReceived > 0 && (
                      <div className="pt-2 border-t border-dashed border-neutral-300 space-y-1 text-xs">
                        <div className="flex justify-between items-center text-emerald-700">
                          <span>Amount Received:</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {formatINR(invoice.paymentReceived)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-rose-700 font-bold">
                          <span>Balance Due:</span>
                          <span className="font-mono tabular-nums">
                            {formatINR(invoice.balanceDue)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Authorized Signatory Block */}
                <div className="mt-6 border border-neutral-200 rounded p-4 text-center bg-neutral-50/50">
                  <div className="text-[10px] text-neutral-500 uppercase tracking-wider mb-8">
                    For <strong className="text-neutral-800">{company.name || 'Authorized Signatory'}</strong>
                  </div>
                  <div className="border-t border-neutral-300 pt-2">
                    <div className="text-xs font-bold text-neutral-900">
                      {company.authorizedSignatory || 'Authorized Signatory'}
                    </div>
                    <div className="text-[10px] text-neutral-500 font-medium">
                      {company.designation ? `${company.designation} (Authorized Signatory)` : 'Authorized Signatory'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Footer Note */}
            <div className="border-t border-neutral-200 pt-3 text-center text-[10px] text-neutral-400">
              This is a computer-generated tax invoice. Thank you for your valued partnership.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
