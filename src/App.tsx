import React, { useState } from 'react';
import { BizProvider, useBiz } from './context/BizContext';
import { AuthGate } from './components/AuthGate';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { AttendancePayrollView } from './components/AttendancePayrollView';
import { InvoiceGeneratorView } from './components/InvoiceGeneratorView';
import { PartySiteMediaView } from './components/PartySiteMediaView';
import { SettingsView } from './components/SettingsView';
import { AlertCircle, X } from 'lucide-react';

function AppContent() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'payroll' | 'invoices' | 'hierarchy' | 'settings'>('dashboard');
  const { company, isLoading, dbError, clearDbError } = useBiz();

  return (
    <div className="min-h-screen bg-neutral-100/60 flex flex-col text-neutral-900">
      {/* Top Header */}
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Database Error Banner (if any Supabase query/mutation fails) */}
      {dbError && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 no-print">
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{dbError}</span>
            </div>
            <button
              onClick={clearDbError}
              className="p-1 rounded hover:bg-rose-100 text-rose-700 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {isLoading ? (
          <div className="space-y-4">
            <div className="h-24 bg-white rounded-xl border border-neutral-200 animate-pulse" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="h-24 bg-white rounded-xl border border-neutral-200 animate-pulse" />
              <div className="h-24 bg-white rounded-xl border border-neutral-200 animate-pulse" />
              <div className="h-24 bg-white rounded-xl border border-neutral-200 animate-pulse" />
              <div className="h-24 bg-white rounded-xl border border-neutral-200 animate-pulse" />
            </div>
            <div className="h-64 bg-white rounded-xl border border-neutral-200 animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
            {activeTab === 'payroll' && <AttendancePayrollView />}
            {activeTab === 'invoices' && <InvoiceGeneratorView />}
            {activeTab === 'hierarchy' && <PartySiteMediaView />}
            {activeTab === 'settings' && <SettingsView />}
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="bg-white border-t border-neutral-200 py-6 text-xs text-neutral-500 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-neutral-800">{company.name || 'PZE ERP'}</span>
            {company.gstin && (
              <>
                <span>·</span>
                <span>
                  GSTIN: <strong className="text-neutral-700 font-mono">{company.gstin}</strong>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4 text-neutral-500">
            <span>Attendance & PT Payroll</span>
            <span>·</span>
            <span>GST Invoicing</span>
            <span>·</span>
            <span>Multi-Party Media Inventory</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthGate>
      {(userEmail, signOut) => (
        <BizProvider userEmail={userEmail} onSignOut={signOut}>
          <AppContent />
        </BizProvider>
      )}
    </AuthGate>
  );
}
