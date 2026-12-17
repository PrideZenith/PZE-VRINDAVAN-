import React, { useState } from 'react';
import { useBiz } from '../context/BizContext';
import { Party, Site, MediaUnit, MediaPartyAssignment, StockTransaction, BillingTransaction } from '../types';
import { formatINR } from '../utils/calculations';
import {
  Layers,
  Building,
  MapPin,
  MonitorPlay,
  Users,
  Plus,
  Package,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Eye,
  SlidersHorizontal,
  Search,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

export const PartySiteMediaView: React.FC = () => {
  const {
    parties,
    addParty,
    addSiteToParty,
    addMediaToSite,
    assignPartyToMedia,
    recordStockMovement,
    recordBillingTransaction,
  } = useBiz();

  // View mode: 'explorer' (Party ➔ Site ➔ Media hierarchy) vs 'centralized' (Centralized Stock Matrix across all sites)
  const [viewMode, setViewMode] = useState<'explorer' | 'centralized'>('explorer');

  // Hierarchy Selection State
  const [selectedPartyId, setSelectedPartyId] = useState<string>(parties[0]?.id || '');
  const [selectedSiteId, setSelectedSiteId] = useState<string>(parties[0]?.sites[0]?.id || '');
  const [selectedMediaId, setSelectedMediaId] = useState<string>(parties[0]?.sites[0]?.mediaUnits[0]?.id || '');

  // Modals state
  const [showAddPartyModal, setShowAddPartyModal] = useState(false);
  const [showAddSiteModal, setShowAddSiteModal] = useState(false);
  const [showAddMediaModal, setShowAddMediaModal] = useState(false);
  const [showAssignPartyModal, setShowAssignPartyModal] = useState(false);
  const [activeStockModal, setActiveStockModal] = useState<{
    parentPartyId: string;
    siteId: string;
    mediaId: string;
    assignedParty: MediaPartyAssignment;
  } | null>(null);

  const [activeLedgerModal, setActiveLedgerModal] = useState<{
    parentPartyId: string;
    siteId: string;
    mediaId: string;
    assignedParty: MediaPartyAssignment;
  } | null>(null);

  // Form states
  const [newPartyForm, setNewPartyForm] = useState({
    name: '',
    code: `PTY-0${parties.length + 1}`,
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    stateCode: '27',
    gstin: '',
    pan: '',
    type: 'Client' as const,
  });

  const [newSiteForm, setNewSiteForm] = useState({
    name: '',
    code: 'SITE-01',
    location: '',
    city: '',
    state: 'Maharashtra',
    supervisor: '',
    supervisorPhone: '',
    notes: '',
  });

  const [newMediaForm, setNewMediaForm] = useState({
    name: '',
    code: 'MED-01',
    type: 'Unipole' as MediaUnit['type'],
    dimensions: '40ft x 20ft',
    facing: 'Main Highway Facing',
    illumination: 'Backlit' as MediaUnit['illumination'],
    monthlyRentalRate: 150000,
    status: 'Occupied' as MediaUnit['status'],
  });

  const [newAssignmentForm, setNewAssignmentForm] = useState({
    partyName: '',
    partyGstin: '',
    role: 'Advertiser' as MediaPartyAssignment['role'],
    unit: 'Flex Vinyl Sheets',
    openingQuantity: 10,
  });

  const [movementForm, setMovementForm] = useState({
    type: 'Inward' as StockTransaction['type'],
    quantity: 1,
    referenceNo: '',
    notes: '',
  });

  const [billingForm, setBillingForm] = useState({
    type: 'Invoice' as BillingTransaction['type'],
    amount: 10000,
    referenceNo: '',
    description: '',
  });

  const [centralSearch, setCentralSearch] = useState('');

  // Currently active selections
  const activeParty = parties.find((p) => p.id === selectedPartyId) || parties[0];
  const activeSite = activeParty?.sites.find((s) => s.id === selectedSiteId) || activeParty?.sites[0];
  const activeMedia = activeSite?.mediaUnits.find((m) => m.id === selectedMediaId) || activeSite?.mediaUnits[0];

  // Handlers
  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartyForm.name) return;
    const created = await addParty(newPartyForm);
    setSelectedPartyId(created.id);
    setSelectedSiteId('');
    setSelectedMediaId('');
    setShowAddPartyModal(false);
    setNewPartyForm({
      name: '',
      code: `PTY-${String(parties.length + 2).padStart(2, '0')}`,
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      state: 'Maharashtra',
      stateCode: '27',
      gstin: '',
      pan: '',
      type: 'Client',
    });
  };

  const handleCreateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeParty || !newSiteForm.name) return;
    const created = await addSiteToParty(activeParty.id, newSiteForm);
    setSelectedSiteId(created.id);
    setSelectedMediaId('');
    setShowAddSiteModal(false);
    setNewSiteForm({
      name: '',
      code: `SITE-${Date.now().toString().slice(-4)}`,
      location: '',
      city: '',
      state: 'Maharashtra',
      supervisor: '',
      supervisorPhone: '',
      notes: '',
    });
  };

  const handleCreateMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeParty || !activeSite || !newMediaForm.name) return;
    const created = await addMediaToSite(activeParty.id, activeSite.id, newMediaForm);
    setSelectedMediaId(created.id);
    setShowAddMediaModal(false);
    setNewMediaForm({
      name: '',
      code: `MED-${Date.now().toString().slice(-4)}`,
      type: 'Unipole',
      dimensions: '40ft x 20ft',
      facing: 'Main Highway Facing',
      illumination: 'Backlit',
      monthlyRentalRate: 150000,
      status: 'Occupied',
    });
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeParty || !activeSite || !activeMedia || !newAssignmentForm.partyName) return;
    await assignPartyToMedia(activeParty.id, activeSite.id, activeMedia.id, {
      partyId: `sub-pty-${Date.now()}`,
      partyName: newAssignmentForm.partyName,
      partyGstin: newAssignmentForm.partyGstin,
      role: newAssignmentForm.role,
      unit: newAssignmentForm.unit,
      openingQuantity: Number(newAssignmentForm.openingQuantity),
    });
    setShowAssignPartyModal(false);
    setNewAssignmentForm({
      partyName: '',
      partyGstin: '',
      role: 'Advertiser',
      unit: 'Flex Vinyl Sheets',
      openingQuantity: 10,
    });
  };

  const handleRecordStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStockModal) return;
    await recordStockMovement(
      activeStockModal.parentPartyId,
      activeStockModal.siteId,
      activeStockModal.mediaId,
      activeStockModal.assignedParty.id,
      {
        type: movementForm.type,
        quantity: Number(movementForm.quantity),
        referenceNo: movementForm.referenceNo || `DC-${Date.now().toString().slice(-4)}`,
        notes: movementForm.notes,
      }
    );
    setActiveStockModal(null);
    setMovementForm({
      type: 'Inward',
      quantity: 1,
      referenceNo: '',
      notes: '',
    });
  };

  const handleRecordBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLedgerModal) return;
    await recordBillingTransaction(
      activeLedgerModal.parentPartyId,
      activeLedgerModal.siteId,
      activeLedgerModal.mediaId,
      activeLedgerModal.assignedParty.id,
      {
        type: billingForm.type,
        amount: Number(billingForm.amount),
        referenceNo: billingForm.referenceNo || `TXN-${Date.now().toString().slice(-4)}`,
        description: billingForm.description || `${billingForm.type} Entry`,
      }
    );
    setActiveLedgerModal(null);
    setBillingForm({
      type: 'Invoice',
      amount: 10000,
      referenceNo: '',
      description: '',
    });
  };

  // Compile all assignments for the Centralized Dashboard Matrix
  const allCentralizedRecords: {
    parentParty: Party;
    site: Site;
    media: MediaUnit;
    assignment: MediaPartyAssignment;
  }[] = [];

  parties.forEach((p) => {
    p.sites.forEach((s) => {
      s.mediaUnits.forEach((m) => {
        m.multiParties.forEach((a) => {
          allCentralizedRecords.push({
            parentParty: p,
            site: s,
            media: m,
            assignment: a,
          });
        });
      });
    });
  });

  const filteredCentralRecords = allCentralizedRecords.filter((rec) => {
    const q = centralSearch.toLowerCase();
    return (
      rec.parentParty.name.toLowerCase().includes(q) ||
      rec.site.name.toLowerCase().includes(q) ||
      rec.media.name.toLowerCase().includes(q) ||
      rec.assignment.partyName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Controller Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-neutral-200">
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
          <button
            onClick={() => setViewMode('explorer')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              viewMode === 'explorer'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Party ➔ Site ➔ Media Hierarchy</span>
          </button>
          <button
            onClick={() => setViewMode('centralized')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              viewMode === 'centralized'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Centralized Stock & Billing Matrix ({allCentralizedRecords.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddPartyModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Main Party</span>
          </button>
        </div>
      </div>

      {/* MODE 1: HIERARCHICAL EXPLORER */}
      {viewMode === 'explorer' && (
        <div className="space-y-6">
          {/* Breadcrumb / Current Location Strip */}
          <div className="p-3 bg-neutral-100/70 rounded-lg border border-neutral-200 flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-600">
            <span className="text-neutral-400">Hierarchy:</span>
            <span className="text-neutral-900 font-bold">{activeParty?.name || 'No Party'}</span>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-neutral-900 font-bold">{activeSite?.name || 'No Site'}</span>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-neutral-900 font-bold">{activeMedia?.name || 'No Media Unit'}</span>
          </div>

          {/* 3-Column Navigation Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Column 1 (3 cols): Parties List */}
            <div className="md:col-span-3 bg-white rounded-xl border border-neutral-200 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-neutral-500" />
                  1. Parties ({parties.length})
                </span>
                <button
                  onClick={() => setShowAddPartyModal(true)}
                  className="p-1 text-neutral-500 hover:text-neutral-900 rounded hover:bg-neutral-100"
                  title="Add Party"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
                {parties.length === 0 ? (
                  <div className="text-center py-10 px-3 text-neutral-500 text-xs space-y-2">
                    <p>No parties added yet.</p>
                    <button
                      onClick={() => setShowAddPartyModal(true)}
                      className="px-3 py-1.5 bg-neutral-900 text-white rounded-md font-semibold hover:bg-neutral-800 cursor-pointer"
                    >
                      + New Main Party
                    </button>
                  </div>
                ) : (
                  parties.map((p) => {
                    const isSelected = p.id === activeParty?.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedPartyId(p.id);
                          if (p.sites.length > 0) {
                            setSelectedSiteId(p.sites[0].id);
                            if (p.sites[0].mediaUnits.length > 0) {
                              setSelectedMediaId(p.sites[0].mediaUnits[0].id);
                            } else {
                              setSelectedMediaId('');
                            }
                          } else {
                            setSelectedSiteId('');
                            setSelectedMediaId('');
                          }
                        }}
                        className={`p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'border-neutral-900 bg-neutral-900 text-white shadow-xs'
                            : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 text-neutral-900'
                        }`}
                      >
                        <div className="font-bold">{p.name}</div>
                        <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                          {p.code} · {p.state || 'India'}
                        </div>
                        <div className={`text-[10px] mt-1 font-mono ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                          {p.sites.length} Sites Managed
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Column 2 (4 cols): Sites under Active Party */}
            <div className="md:col-span-4 bg-white rounded-xl border border-neutral-200 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-neutral-500" />
                  2. Sites ({activeParty?.sites.length || 0})
                </span>
                <button
                  disabled={!activeParty}
                  onClick={() => setShowAddSiteModal(true)}
                  className="p-1 text-neutral-500 hover:text-neutral-900 rounded hover:bg-neutral-100 disabled:opacity-30"
                  title="Add Site to this Party"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {!activeParty ? (
                <div className="text-center py-10 text-neutral-400 text-xs">
                  Create or select a Main Party first to add sites.
                </div>
              ) : activeParty.sites.length === 0 ? (
                <div className="text-center py-10 text-neutral-400 text-xs">
                  No sites under {activeParty.name} yet. Click + to create first site!
                </div>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {activeParty?.sites.map((s) => {
                    const isSelected = s.id === activeSite?.id;
                    return (
                      <div
                        key={s.id}
                        onClick={() => {
                          setSelectedSiteId(s.id);
                          if (s.mediaUnits.length > 0) {
                            setSelectedMediaId(s.mediaUnits[0].id);
                          }
                        }}
                        className={`p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/70 text-blue-950 shadow-xs'
                            : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 text-neutral-900'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between">
                          <span>{s.name}</span>
                          <span className="font-mono text-[10px] text-neutral-500">{s.code}</span>
                        </div>
                        <div className="text-[11px] text-neutral-600 mt-0.5 line-clamp-1">
                          {s.location}, {s.city}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[10px] text-neutral-500">
                          <span>Supervisor: {s.supervisor}</span>
                          <span className="font-semibold text-blue-800">{s.mediaUnits.length} Media Units</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Column 3 (5 cols): Media Units under Active Site */}
            <div className="md:col-span-5 bg-white rounded-xl border border-neutral-200 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                  <MonitorPlay className="w-3.5 h-3.5 text-neutral-500" />
                  3. Media Inventory Units ({activeSite?.mediaUnits.length || 0})
                </span>
                <button
                  disabled={!activeSite}
                  onClick={() => setShowAddMediaModal(true)}
                  className="p-1 text-neutral-500 hover:text-neutral-900 rounded hover:bg-neutral-100 disabled:opacity-30"
                  title="Add Media to Site"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {!activeSite || activeSite.mediaUnits.length === 0 ? (
                <div className="text-center py-10 text-neutral-400 text-xs">
                  No media units inside this site. Click + to add a Billboard, LED screen, or Unipole.
                </div>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {activeSite.mediaUnits.map((m) => {
                    const isSelected = m.id === activeMedia?.id;
                    return (
                      <div
                        key={m.id}
                        onClick={() => setSelectedMediaId(m.id)}
                        className={`p-3.5 rounded-lg border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'border-neutral-900 bg-neutral-50 text-neutral-900 ring-1 ring-neutral-900'
                            : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-bold text-sm text-neutral-900">{m.name}</span>
                            <div className="text-[11px] text-neutral-500 font-mono mt-0.5">
                              {m.code} · {m.type} · {m.dimensions}
                            </div>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            m.status === 'Occupied' ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-600'
                          }`}>
                            {m.status}
                          </span>
                        </div>

                        <div className="mt-2 text-[11px] text-neutral-600">
                          Facing: {m.facing} · {m.illumination}
                        </div>

                        <div className="mt-2 pt-2 border-t border-neutral-200/70 flex items-center justify-between text-xs">
                          <span className="font-mono text-neutral-600">
                            Rent: <strong>{formatINR(m.monthlyRentalRate)}</strong>/mo
                          </span>
                          <span className="font-semibold text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded">
                            {m.multiParties.length} Parties Assigned
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* LEVEL 4: MULTI-PARTY STOCK & BILLING LEDGER ON SELECTED MEDIA UNIT */}
          {activeMedia && (
            <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-neutral-900">
                      Multi-Party Stock & Billing Ledger for: {activeMedia.name}
                    </h3>
                    <span className="text-xs px-2 py-0.5 bg-neutral-100 text-neutral-700 font-mono rounded">
                      {activeMedia.code}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Individual stock levels (Opening Qty, Inward, Outward) and segregated billing ledgers for all parties sharing this media unit.
                  </p>
                </div>

                <button
                  onClick={() => setShowAssignPartyModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign Party to this Media</span>
                </button>
              </div>

              {activeMedia.multiParties.length === 0 ? (
                <div className="text-center py-12 text-neutral-400 text-xs">
                  No parties assigned to this media unit yet. Click "Assign Party to this Media" above to set Opening Quantity and start tracking!
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {activeMedia.multiParties.map((assignment) => {
                    const isLowStock = assignment.currentStock <= 2;

                    return (
                      <div
                        key={assignment.id}
                        className="border border-neutral-200 rounded-xl p-5 bg-neutral-50/50 space-y-4 hover:shadow-xs transition-shadow"
                      >
                        {/* Assignment Header */}
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-neutral-900">
                                {assignment.partyName}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-900">
                                {assignment.role}
                              </span>
                            </div>
                            <div className="text-xs text-neutral-500 font-mono mt-0.5">
                              GSTIN: {assignment.partyGstin || 'Unregistered'}
                            </div>
                          </div>

                          <span className={`text-xs font-bold px-2 py-1 rounded flex items-center gap-1 ${
                            isLowStock ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {isLowStock ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                            {isLowStock ? 'Low Stock' : 'Stock Healthy'}
                          </span>
                        </div>

                        {/* Stock Balance Visual Card */}
                        <div className="grid grid-cols-3 gap-2 bg-white p-3 rounded-lg border border-neutral-200 text-center text-xs">
                          <div>
                            <span className="text-neutral-500 text-[10px] block">Opening Qty</span>
                            <span className="font-mono font-bold text-sm text-neutral-800">
                              {assignment.openingQuantity}
                            </span>
                            <span className="text-[9px] text-neutral-400 block truncate">{assignment.unit}</span>
                          </div>

                          <div className="border-x border-neutral-100">
                            <span className="text-neutral-500 text-[10px] block">Movements</span>
                            <span className="font-mono font-bold text-sm text-neutral-800">
                              {assignment.stockTransactions.length} Logged
                            </span>
                            <span className="text-[9px] text-neutral-400 block">In / Out Txns</span>
                          </div>

                          <div>
                            <span className="text-neutral-500 text-[10px] block">Current Stock</span>
                            <span className={`font-mono font-bold text-base block ${
                              isLowStock ? 'text-rose-700' : 'text-emerald-700'
                            }`}>
                              {assignment.currentStock}
                            </span>
                            <span className="text-[9px] text-neutral-500 font-medium block truncate">
                              {assignment.unit} Available
                            </span>
                          </div>
                        </div>

                        {/* Billing Balance Summary Card */}
                        <div className="grid grid-cols-3 gap-2 bg-white p-3 rounded-lg border border-neutral-200 text-center text-xs">
                          <div>
                            <span className="text-neutral-500 text-[10px] block">Total Billed</span>
                            <span className="font-mono font-bold text-xs text-neutral-800 block">
                              {formatINR(assignment.totalBilled)}
                            </span>
                          </div>

                          <div className="border-x border-neutral-100">
                            <span className="text-neutral-500 text-[10px] block">Total Paid</span>
                            <span className="font-mono font-bold text-xs text-emerald-700 block">
                              {formatINR(assignment.totalPaid)}
                            </span>
                          </div>

                          <div>
                            <span className="text-neutral-500 text-[10px] block">Due Balance</span>
                            <span className={`font-mono font-bold text-xs block ${
                              assignment.outstandingBalance > 0 ? 'text-rose-700' : 'text-neutral-700'
                            }`}>
                              {formatINR(assignment.outstandingBalance)}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-200">
                          <button
                            onClick={() =>
                              setActiveStockModal({
                                parentPartyId: activeParty.id,
                                siteId: activeSite.id,
                                mediaId: activeMedia.id,
                                assignedParty: assignment,
                              })
                            }
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-neutral-300 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
                          >
                            <Package className="w-3.5 h-3.5 text-neutral-600" />
                            <span>Log Stock Movement</span>
                          </button>

                          <button
                            onClick={() =>
                              setActiveLedgerModal({
                                parentPartyId: activeParty.id,
                                siteId: activeSite.id,
                                mediaId: activeMedia.id,
                                assignedParty: assignment,
                              })
                            }
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-neutral-300 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5 text-neutral-600" />
                            <span>Party Ledger & Bill</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: CENTRALIZED STOCK & BILLING MATRIX */}
      {viewMode === 'centralized' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div>
              <span className="text-sm font-bold text-neutral-900">
                Centralized Multi-Party Stock & Media Matrix
              </span>
              <p className="text-xs text-neutral-500">
                Unified live overview of all sites, media units, assigned parties, current stock levels, and accounts.
              </p>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search party, site, or media..."
                value={centralSearch}
                onChange={(e) => setCentralSearch(e.target.value)}
                className="w-full sm:w-72 px-3 py-1.5 text-xs bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-hidden"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-neutral-100 text-neutral-700 font-semibold border-b border-neutral-200">
                    <th className="py-3 px-4">Site & Location</th>
                    <th className="py-3 px-4">Media Unit</th>
                    <th className="py-3 px-4">Assigned Party</th>
                    <th className="py-3 px-3 text-center">Material Unit</th>
                    <th className="py-3 px-3 text-right">Opening Qty</th>
                    <th className="py-3 px-3 text-right font-bold text-neutral-900">Current Stock</th>
                    <th className="py-3 px-3 text-right">Total Billed</th>
                    <th className="py-3 px-3 text-right font-bold">Outstanding</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filteredCentralRecords.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-neutral-500 text-xs">
                        {allCentralizedRecords.length === 0
                          ? 'No party stock allocations yet. Create a Party ➔ Site ➔ Media Unit and assign parties with opening quantities.'
                          : 'No matching stock allocations found for your search filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredCentralRecords.map((item, idx) => {
                      const isLow = item.assignment.currentStock <= 2;
                      return (
                        <tr key={idx} className="hover:bg-neutral-50/50">
                          <td className="py-3 px-4">
                            <div className="font-bold text-neutral-900">{item.site.name}</div>
                            <div className="text-[10px] text-neutral-500 font-mono">
                              {item.site.city} ({item.parentParty.name})
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-semibold text-neutral-900">{item.media.name}</div>
                            <div className="text-[10px] text-neutral-500 font-mono">
                              {item.media.dimensions} · {item.media.type}
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-bold text-neutral-900">{item.assignment.partyName}</div>
                            <div className="text-[10px] text-blue-700 font-medium">
                              Role: {item.assignment.role}
                            </div>
                          </td>

                          <td className="py-3 px-3 text-center font-mono text-neutral-600">
                            {item.assignment.unit}
                          </td>

                          <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-600">
                            {item.assignment.openingQuantity}
                          </td>

                          <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                            <span className={`inline-block px-2 py-0.5 rounded text-xs ${
                              isLow ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {item.assignment.currentStock}
                            </span>
                          </td>

                          <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-700">
                            {formatINR(item.assignment.totalBilled)}
                          </td>

                          <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-neutral-900">
                            {formatINR(item.assignment.outstandingBalance)}
                          </td>

                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => {
                                setViewMode('explorer');
                                setSelectedPartyId(item.parentParty.id);
                                setSelectedSiteId(item.site.id);
                                setSelectedMediaId(item.media.id);
                              }}
                              className="px-2.5 py-1 text-xs font-semibold bg-white border border-neutral-300 rounded hover:bg-neutral-100 cursor-pointer"
                            >
                              Explore
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD MAIN PARTY */}
      {showAddPartyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-neutral-200 max-w-lg w-full p-6 text-xs">
            <h3 className="text-base font-bold text-neutral-900 mb-4">Create New Main Party (Client / Entity)</h3>
            <form onSubmit={handleCreateParty} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Party Code</label>
                  <input
                    type="text"
                    required
                    value={newPartyForm.code}
                    onChange={(e) => setNewPartyForm({ ...newPartyForm, code: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Party Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Skyline Infra Ltd"
                    value={newPartyForm.name}
                    onChange={(e) => setNewPartyForm({ ...newPartyForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={newPartyForm.contactPerson}
                    onChange={(e) => setNewPartyForm({ ...newPartyForm, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={newPartyForm.phone}
                    onChange={(e) => setNewPartyForm({ ...newPartyForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Registered Address</label>
                <input
                  type="text"
                  value={newPartyForm.address}
                  onChange={(e) => setNewPartyForm({ ...newPartyForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">State</label>
                  <input
                    type="text"
                    value={newPartyForm.state}
                    onChange={(e) => setNewPartyForm({ ...newPartyForm, state: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">GSTIN</label>
                  <input
                    type="text"
                    placeholder="27AABC..."
                    value={newPartyForm.gstin}
                    onChange={(e) => setNewPartyForm({ ...newPartyForm, gstin: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono uppercase"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAddPartyModal(false)}
                  className="px-4 py-2 border border-neutral-300 rounded font-semibold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white rounded font-semibold hover:bg-neutral-800"
                >
                  Save Party
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD SITE TO PARTY */}
      {showAddSiteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-neutral-200 max-w-lg w-full p-6 text-xs">
            <h3 className="text-base font-bold text-neutral-900 mb-1">Create Site inside {activeParty?.name}</h3>
            <p className="text-neutral-500 mb-4">Add a physical location / project site under this party.</p>
            <form onSubmit={handleCreateSite} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Site Code</label>
                  <input
                    type="text"
                    required
                    value={newSiteForm.code}
                    onChange={(e) => setNewSiteForm({ ...newSiteForm, code: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Site Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ring Road Overbridge Site"
                    value={newSiteForm.name}
                    onChange={(e) => setNewSiteForm({ ...newSiteForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Location Details</label>
                <input
                  type="text"
                  placeholder="Address, Landmark, Highway marker..."
                  value={newSiteForm.location}
                  onChange={(e) => setNewSiteForm({ ...newSiteForm, location: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">City</label>
                  <input
                    type="text"
                    value={newSiteForm.city}
                    onChange={(e) => setNewSiteForm({ ...newSiteForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Site Supervisor</label>
                  <input
                    type="text"
                    value={newSiteForm.supervisor}
                    onChange={(e) => setNewSiteForm({ ...newSiteForm, supervisor: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAddSiteModal(false)}
                  className="px-4 py-2 border border-neutral-300 rounded font-semibold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white rounded font-semibold hover:bg-neutral-800"
                >
                  Save Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD MEDIA UNIT TO SITE */}
      {showAddMediaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-neutral-200 max-w-lg w-full p-6 text-xs">
            <h3 className="text-base font-bold text-neutral-900 mb-1">Create Media Unit inside {activeSite?.name}</h3>
            <p className="text-neutral-500 mb-4">Add a billboard, LED screen, unipole, or kiosk asset.</p>
            <form onSubmit={handleCreateMedia} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Media Code</label>
                  <input
                    type="text"
                    required
                    value={newMediaForm.code}
                    onChange={(e) => setNewMediaForm({ ...newMediaForm, code: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Media Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. North-Facing Mega Unipole"
                    value={newMediaForm.name}
                    onChange={(e) => setNewMediaForm({ ...newMediaForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Media Type</label>
                  <select
                    value={newMediaForm.type}
                    onChange={(e) => setNewMediaForm({ ...newMediaForm, type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-medium"
                  >
                    <option value="Unipole">Unipole</option>
                    <option value="Digital LED">Digital LED</option>
                    <option value="Hoarding">Hoarding / Billboard</option>
                    <option value="Gantry">Gantry</option>
                    <option value="Kiosk">Kiosk</option>
                    <option value="Display Board">Display Board</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Dimensions</label>
                  <input
                    type="text"
                    placeholder="e.g. 40ft x 20ft"
                    value={newMediaForm.dimensions}
                    onChange={(e) => setNewMediaForm({ ...newMediaForm, dimensions: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Illumination</label>
                  <select
                    value={newMediaForm.illumination}
                    onChange={(e) => setNewMediaForm({ ...newMediaForm, illumination: e.target.value as any })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  >
                    <option value="Backlit">Backlit</option>
                    <option value="Frontlit">Frontlit</option>
                    <option value="Digital / LED">Digital / LED</option>
                    <option value="Non-lit">Non-lit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Monthly Rate (₹)</label>
                  <input
                    type="number"
                    value={newMediaForm.monthlyRentalRate}
                    onChange={(e) => setNewMediaForm({ ...newMediaForm, monthlyRentalRate: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAddMediaModal(false)}
                  className="px-4 py-2 border border-neutral-300 rounded font-semibold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white rounded font-semibold hover:bg-neutral-800"
                >
                  Save Media
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ASSIGN MULTI-PARTY TO MEDIA (WITH OPENING QUANTITY) */}
      {showAssignPartyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-neutral-200 max-w-lg w-full p-6 text-xs">
            <h3 className="text-base font-bold text-neutral-900 mb-1">
              Assign Party to {activeMedia?.name}
            </h3>
            <p className="text-neutral-500 mb-4">
              Add a party/client to this media unit with opening stock quantity for individual tracking and billing.
            </p>
            <form onSubmit={handleCreateAssignment} className="space-y-4">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Party / Advertiser Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Media Agency / Titan Brand"
                  value={newAssignmentForm.partyName}
                  onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, partyName: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Role on this Media</label>
                  <select
                    value={newAssignmentForm.role}
                    onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, role: e.target.value as any })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  >
                    <option value="Advertiser">Advertiser (Direct Brand)</option>
                    <option value="Agency">Media Agency</option>
                    <option value="Sub-Vendor">Sub-Vendor / Contractor</option>
                    <option value="Co-Owner">Co-Owner</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">GSTIN</label>
                  <input
                    type="text"
                    placeholder="27AABC..."
                    value={newAssignmentForm.partyGstin}
                    onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, partyGstin: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Stock Unit of Measure</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Flex Vinyl Sheets / Airtime Slots"
                    value={newAssignmentForm.unit}
                    onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-medium"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Opening Quantity</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newAssignmentForm.openingQuantity}
                    onChange={(e) => setNewAssignmentForm({ ...newAssignmentForm, openingQuantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono text-base font-bold text-neutral-900"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAssignPartyModal(false)}
                  className="px-4 py-2 border border-neutral-300 rounded font-semibold text-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white rounded font-semibold hover:bg-neutral-800"
                >
                  Assign Party & Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: LOG STOCK MOVEMENT */}
      {activeStockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-neutral-200 max-w-lg w-full p-6 text-xs">
            <h3 className="text-base font-bold text-neutral-900 mb-1">
              Log Stock Movement: {activeStockModal.assignedParty.partyName}
            </h3>
            <p className="text-neutral-500 mb-4">
              Current stock level: <strong>{activeStockModal.assignedParty.currentStock} {activeStockModal.assignedParty.unit}</strong>
            </p>

            <form onSubmit={handleRecordStock} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Movement Type</label>
                  <select
                    value={movementForm.type}
                    onChange={(e) => setMovementForm({ ...movementForm, type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-semibold"
                  >
                    <option value="Inward">Inward (Stock Received +)</option>
                    <option value="Outward">Outward (Consumed / Installed -)</option>
                    <option value="Adjustment">Adjustment (Reset to Value)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Quantity ({activeStockModal.assignedParty.unit})</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={movementForm.quantity}
                    onChange={(e) => setMovementForm({ ...movementForm, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono font-bold text-base"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Challan / DC / Ref #</label>
                  <input
                    type="text"
                    placeholder="DC-2026-01"
                    value={movementForm.referenceNo}
                    onChange={(e) => setMovementForm({ ...movementForm, referenceNo: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Notes / Installation Details</label>
                  <input
                    type="text"
                    placeholder="Brand campaign flex installation..."
                    value={movementForm.notes}
                    onChange={(e) => setMovementForm({ ...movementForm, notes: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
              </div>

              {/* Movement History preview */}
              <div className="mt-4 pt-3 border-t border-neutral-200">
                <span className="font-bold text-neutral-800 text-[11px] uppercase tracking-wider block mb-2">
                  Recent Movement History:
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {activeStockModal.assignedParty.stockTransactions.map((stk) => (
                    <div key={stk.id} className="p-2 rounded bg-neutral-50 border border-neutral-200 flex justify-between items-center text-[11px]">
                      <div>
                        <span className={`font-bold ${stk.type === 'Inward' ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {stk.type}: {stk.quantity} {activeStockModal.assignedParty.unit}
                        </span>
                        <div className="text-[10px] text-neutral-500">{stk.date} · {stk.referenceNo}</div>
                      </div>
                      <div className="font-mono text-neutral-800 font-semibold">
                        Bal: {stk.balanceAfter}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setActiveStockModal(null)}
                  className="px-4 py-2 border border-neutral-300 rounded font-semibold text-neutral-700"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white rounded font-semibold hover:bg-neutral-800"
                >
                  Record Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PARTY BILLING LEDGER */}
      {activeLedgerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-neutral-200 max-w-lg w-full p-6 text-xs">
            <h3 className="text-base font-bold text-neutral-900 mb-1">
              Billing Ledger: {activeLedgerModal.assignedParty.partyName}
            </h3>
            <p className="text-neutral-500 mb-4">
              Billed: {formatINR(activeLedgerModal.assignedParty.totalBilled)} · Paid: {formatINR(activeLedgerModal.assignedParty.totalPaid)} · Outstanding: <strong className="text-rose-700">{formatINR(activeLedgerModal.assignedParty.outstandingBalance)}</strong>
            </p>

            <form onSubmit={handleRecordBilling} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Transaction Type</label>
                  <select
                    value={billingForm.type}
                    onChange={(e) => setBillingForm({ ...billingForm, type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-semibold"
                  >
                    <option value="Invoice">Invoice (Add Bill / Debit +)</option>
                    <option value="Payment">Payment Received (Credit -)</option>
                    <option value="Credit">Credit Note</option>
                    <option value="Debit">Debit Note</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={billingForm.amount}
                    onChange={(e) => setBillingForm({ ...billingForm, amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono font-bold text-base"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Invoice / Receipt #</label>
                  <input
                    type="text"
                    placeholder="INV-2026-01"
                    value={billingForm.referenceNo}
                    onChange={(e) => setBillingForm({ ...billingForm, referenceNo: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Description</label>
                  <input
                    type="text"
                    placeholder="Monthly rental / Part payment..."
                    value={billingForm.description}
                    onChange={(e) => setBillingForm({ ...billingForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded"
                  />
                </div>
              </div>

              {/* Transactions History */}
              <div className="mt-4 pt-3 border-t border-neutral-200">
                <span className="font-bold text-neutral-800 text-[11px] uppercase tracking-wider block mb-2">
                  Transaction History:
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {activeLedgerModal.assignedParty.billingTransactions.length === 0 ? (
                    <div className="text-neutral-400 text-center py-4">No billing transactions recorded yet.</div>
                  ) : (
                    activeLedgerModal.assignedParty.billingTransactions.map((tx) => (
                      <div key={tx.id} className="p-2 rounded bg-neutral-50 border border-neutral-200 flex justify-between items-center text-[11px]">
                        <div>
                          <span className={`font-bold ${tx.type === 'Payment' ? 'text-emerald-700' : 'text-neutral-900'}`}>
                            {tx.type}: {formatINR(tx.amount)}
                          </span>
                          <div className="text-[10px] text-neutral-500">{tx.date} · {tx.referenceNo} ({tx.description})</div>
                        </div>
                        <div className="font-mono text-neutral-800 font-semibold">
                          Due: {formatINR(tx.balanceAfter)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setActiveLedgerModal(null)}
                  className="px-4 py-2 border border-neutral-300 rounded font-semibold text-neutral-700"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white rounded font-semibold hover:bg-neutral-800"
                >
                  Record Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
