import React, { useState, useEffect } from 'react';
import { useBiz } from '../context/BizContext';
import { CompanyProfile } from '../types';
import {
  Building2,
  Sliders,
  Download,
  Upload,
  RefreshCcw,
  CheckCircle2,
  ShieldCheck,
  Save,
  LogOut,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    company,
    updateCompany,
    resetPTConfig,
    refreshFromDatabase,
    exportDataJSON,
    importDataJSON,
    isSupabaseMode,
    userEmail,
    signOut,
  } = useBiz();

  const [companyForm, setCompanyForm] = useState<CompanyProfile>(company);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  useEffect(() => {
    setCompanyForm(company);
  }, [company]);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCompany(companyForm);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = () => {
    const jsonStr = exportDataJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pze-erp-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      setImportStatus('Restoring records...');
      const ok = await importDataJSON(content);
      if (ok) {
        setImportStatus(
          isSupabaseMode
            ? 'Backup restored to Supabase database successfully!'
            : 'Backup restored to preview workspace.'
        );
        setTimeout(() => setImportStatus(null), 4000);
      } else {
        setImportStatus('Failed to restore backup. Please verify JSON format and database connection.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-neutral-900">
            Business Management & Letterhead Customization
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Configure company profile, letterhead layout, bank details for GST invoices, statutory Professional Tax (PT) rules, and database backups.
          </p>
        </div>
        {isSupabaseMode && userEmail && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-neutral-600 font-medium">{userEmail}</span>
            <button
              onClick={() => void signOut()}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-300 rounded-lg font-semibold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Company & Letterhead Studio */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-neutral-200 shadow-2xs p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <span className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-neutral-600" />
              Company Profile & Invoice Letterhead Settings
            </span>
            {saveSuccess && (
              <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved to Database!
              </span>
            )}
          </div>

          <form onSubmit={handleSaveCompany} className="space-y-5 text-xs">
            {/* Basic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Company / Entity Name</label>
                <input
                  type="text"
                  required
                  placeholder="Enter your legal company name"
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-md font-semibold"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Tagline / Business Nature</label>
                <input
                  type="text"
                  placeholder="e.g. Outdoor Advertising & Media Solutions"
                  value={companyForm.tagline}
                  onChange={(e) => setCompanyForm({ ...companyForm, tagline: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">Full Registered Address</label>
              <input
                type="text"
                required
                placeholder="Street, Building, Industrial Estate"
                value={companyForm.address}
                onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-md"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">City</label>
                <input
                  type="text"
                  required
                  value={companyForm.city}
                  onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">State</label>
                <input
                  type="text"
                  required
                  value={companyForm.state}
                  onChange={(e) => setCompanyForm({ ...companyForm, state: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">State Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 27"
                  value={companyForm.stateCode}
                  onChange={(e) => setCompanyForm({ ...companyForm, stateCode: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">PIN Code</label>
                <input
                  type="text"
                  required
                  value={companyForm.pincode}
                  onChange={(e) => setCompanyForm({ ...companyForm, pincode: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Phone</label>
                <input
                  type="text"
                  value={companyForm.phone}
                  onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Billing Email</label>
                <input
                  type="email"
                  value={companyForm.email}
                  onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Website</label>
                <input
                  type="text"
                  value={companyForm.website}
                  onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                />
              </div>
            </div>

            {/* Statutory Tax Numbers */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">GSTIN</label>
                <input
                  type="text"
                  required
                  placeholder="15-digit GSTIN"
                  value={companyForm.gstin}
                  onChange={(e) => setCompanyForm({ ...companyForm, gstin: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono uppercase font-semibold"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-bold mb-1">PAN Number</label>
                <input
                  type="text"
                  required
                  placeholder="10-char PAN"
                  value={companyForm.pan}
                  onChange={(e) => setCompanyForm({ ...companyForm, pan: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono uppercase font-semibold"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">CIN (Optional)</label>
                <input
                  type="text"
                  value={companyForm.cin || ''}
                  onChange={(e) => setCompanyForm({ ...companyForm, cin: e.target.value })}
                  className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono"
                />
              </div>
            </div>

            {/* Bank Details for Invoice Print */}
            <div className="space-y-3 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
              <span className="font-bold text-neutral-800 uppercase text-[11px] tracking-wider block">
                Bank Remittance Details (Printed on Invoice Letterhead)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Bank Name</label>
                  <input
                    type="text"
                    required
                    value={companyForm.bankName}
                    onChange={(e) => setCompanyForm({ ...companyForm, bankName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Account Holder Name</label>
                  <input
                    type="text"
                    required
                    value={companyForm.accountHolder}
                    onChange={(e) => setCompanyForm({ ...companyForm, accountHolder: e.target.value })}
                    className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Account Number</label>
                  <input
                    type="text"
                    required
                    value={companyForm.accountNo}
                    onChange={(e) => setCompanyForm({ ...companyForm, accountNo: e.target.value })}
                    className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">IFSC Code</label>
                  <input
                    type="text"
                    required
                    value={companyForm.ifsc}
                    onChange={(e) => setCompanyForm({ ...companyForm, ifsc: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Branch Name</label>
                  <input
                    type="text"
                    value={companyForm.branch}
                    onChange={(e) => setCompanyForm({ ...companyForm, branch: e.target.value })}
                    className="w-full px-3 py-1.5 border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">UPI ID (Optional)</label>
                  <input
                    type="text"
                    value={companyForm.upiId || ''}
                    onChange={(e) => setCompanyForm({ ...companyForm, upiId: e.target.value })}
                    className="w-full px-3 py-1.5 border border-neutral-300 rounded-md font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Authorized Signatory */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Authorized Signatory Name</label>
                <input
                  type="text"
                  required
                  value={companyForm.authorizedSignatory}
                  onChange={(e) => setCompanyForm({ ...companyForm, authorizedSignatory: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-md font-semibold"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Designation</label>
                <input
                  type="text"
                  required
                  value={companyForm.designation}
                  onChange={(e) => setCompanyForm({ ...companyForm, designation: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-md"
                />
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column (4 cols): Professional Tax Rule & Data Management */}
        <div className="lg:col-span-4 space-y-6">
          {/* PT Statutory Slabs Configuration Display */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                Statutory Professional Tax (PT)
              </span>
              <button
                onClick={() => void resetPTConfig()}
                className="text-[10px] text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Restore Defaults
              </button>
            </div>

            <p className="text-xs text-neutral-600">
              Configured Indian Professional Tax statutory deductions:
            </p>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200">
                <div className="font-bold text-blue-900 mb-1">
                  1. Regular Months (Jan, Mar-Dec):
                </div>
                <ul className="space-y-1 text-neutral-700 font-mono text-[11px]">
                  <li>• Salary &le; ₹7,500 &rarr; <strong>₹0 (Exempt)</strong></li>
                  <li>• Salary &gt; ₹7,500 to ₹10,000 &rarr; <strong>₹175 PT</strong></li>
                  <li>• Salary &gt; ₹10,000 &rarr; <strong className="text-blue-900">₹200 PT</strong></li>
                </ul>
              </div>

              <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200">
                <div className="font-bold text-amber-900 mb-1">
                  2. February Month (Special Slab):
                </div>
                <ul className="space-y-1 text-neutral-700 font-mono text-[11px]">
                  <li>• Salary &le; ₹7,500 &rarr; <strong>₹0 (Exempt)</strong></li>
                  <li>• Salary &gt; ₹7,500 to ₹10,000 &rarr; <strong>₹175 PT</strong></li>
                  <li>• Salary &gt; ₹10,000 &rarr; <strong className="text-amber-900">₹300 PT</strong></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Data Backup & Restore */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs p-5 space-y-4">
            <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-neutral-200 pb-2">
              <Sliders className="w-4 h-4 text-neutral-600" />
              Database Backup & Restore
            </span>

            <p className="text-xs text-neutral-600">
              {isSupabaseMode
                ? 'All parties, sites, stock movements, attendance, and invoices are stored in Supabase PostgreSQL. Download regular JSON backups to a local Windows folder.'
                : 'Preview mode active (no Supabase database connected). Configure .env.local to sync with Supabase.'}
            </p>

            <div className="space-y-2">
              <button
                onClick={handleDownloadBackup}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Backup (JSON)</span>
              </button>

              <label className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-neutral-300 hover:bg-neutral-50 text-neutral-800 rounded-lg transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Restore Backup (JSON)</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>

              {importStatus && (
                <div className="text-[11px] p-2 bg-neutral-100 rounded text-neutral-800 text-center">
                  {importStatus}
                </div>
              )}
            </div>

            {isSupabaseMode && (
              <div className="pt-3 border-t border-neutral-200">
                <button
                  onClick={() => void refreshFromDatabase()}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 rounded transition-colors cursor-pointer"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  <span>Sync Latest from Supabase</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
