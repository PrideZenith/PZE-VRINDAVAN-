import { supabase } from '../lib/supabase';
import {
  AttendanceRecord,
  BillingTransaction,
  CompanyProfile,
  Employee,
  Invoice,
  MediaPartyAssignment,
  MediaUnit,
  Party,
  PTRuleConfig,
  SalarySlip,
  Site,
  StockTransaction,
} from '../types';
import { DEFAULT_PT_CONFIG } from '../utils/calculations';

export const EMPTY_COMPANY_PROFILE: CompanyProfile = {
  name: '',
  tagline: '',
  address: '',
  city: '',
  state: '',
  stateCode: '',
  pincode: '',
  gstin: '',
  pan: '',
  cin: '',
  phone: '',
  email: '',
  website: '',
  bankName: '',
  accountHolder: '',
  accountNo: '',
  ifsc: '',
  branch: '',
  upiId: '',
  letterheadTheme: 'executive',
  authorizedSignatory: '',
  designation: '',
  terms: [
    'Payment is due within 15 days of invoice date unless negotiated otherwise.',
    'All disputes are subject to local jurisdiction.',
  ],
};

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please check .env.local.');
  }
  return supabase;
}

export interface SalarySlipStatusRow {
  id: string;
  employee_id: string;
  month: number;
  year: number;
  status: SalarySlip['status'];
  payment_date: string | null;
  payment_mode: string | null;
  other_deductions: number;
}

export interface LoadedErpData {
  company: CompanyProfile;
  ptConfig: PTRuleConfig;
  employees: Employee[];
  attendance: AttendanceRecord[];
  salarySlipStatuses: SalarySlipStatusRow[];
  parties: Party[];
  invoices: Invoice[];
}

export async function fetchAllErpData(): Promise<LoadedErpData> {
  const db = requireClient();

  const [
    companyRes,
    empRes,
    attRes,
    slipRes,
    partiesRes,
    sitesRes,
    mediaRes,
    assignRes,
    stockTxRes,
    billingTxRes,
    invRes,
  ] = await Promise.all([
    db.from('company_profiles').select('*').eq('id', 'default').maybeSingle(),
    db.from('employees').select('*').order('code', { ascending: true }),
    db.from('attendance_records').select('*').order('date', { ascending: true }),
    db.from('salary_slip_records').select('*'),
    db.from('parties').select('*').order('name', { ascending: true }),
    db.from('sites').select('*').order('name', { ascending: true }),
    db.from('media_units').select('*').order('name', { ascending: true }),
    db.from('media_party_assignments').select('*').order('created_at', { ascending: true }),
    db.from('stock_transactions').select('*').order('created_at', { ascending: false }),
    db.from('billing_transactions').select('*').order('created_at', { ascending: false }),
    db.from('invoices').select('*').order('invoice_date', { ascending: false }),
  ]);

  const errors = [
    companyRes.error,
    empRes.error,
    attRes.error,
    slipRes.error,
    partiesRes.error,
    sitesRes.error,
    mediaRes.error,
    assignRes.error,
    stockTxRes.error,
    billingTxRes.error,
    invRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]?.message || 'Failed to load data from Supabase.');
  }

  // Hydrate Company Profile & PT Config
  const cRow = companyRes.data;
  const company: CompanyProfile = cRow
    ? {
        name: cRow.name || '',
        tagline: cRow.tagline || '',
        address: cRow.address || '',
        city: cRow.city || '',
        state: cRow.state || '',
        stateCode: cRow.state_code || '',
        pincode: cRow.pincode || '',
        gstin: cRow.gstin || '',
        pan: cRow.pan || '',
        cin: cRow.cin || '',
        phone: cRow.phone || '',
        email: cRow.email || '',
        website: cRow.website || '',
        bankName: cRow.bank_name || '',
        accountHolder: cRow.account_holder || '',
        accountNo: cRow.account_no || '',
        ifsc: cRow.ifsc || '',
        branch: cRow.branch || '',
        upiId: cRow.upi_id || '',
        letterheadTheme: cRow.letterhead_theme || 'executive',
        authorizedSignatory: cRow.authorized_signatory || '',
        designation: cRow.designation || '',
        terms: Array.isArray(cRow.terms) && cRow.terms.length > 0 ? cRow.terms : EMPTY_COMPANY_PROFILE.terms,
      }
    : { ...EMPTY_COMPANY_PROFILE };

  const ptConfig: PTRuleConfig = cRow?.pt_config ? cRow.pt_config : DEFAULT_PT_CONFIG;

  // Hydrate Employees
  const employees: Employee[] = (empRes.data || []).map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    designation: r.designation,
    department: r.department,
    baseSalary: Number(r.base_salary || 0),
    allowances: Number(r.allowances || 0),
    joiningDate: r.joining_date || '',
    phone: r.phone || '',
    email: r.email || '',
    pan: r.pan || '',
    bankAccount: r.bank_account || '',
    ifsc: r.ifsc || '',
    status: r.status || 'active',
  }));

  // Hydrate Attendance
  const attendance: AttendanceRecord[] = (attRes.data || []).map((r) => ({
    id: r.id,
    employeeId: r.employee_id,
    date: r.date,
    status: r.status,
    overtimeHours: Number(r.overtime_hours || 0),
    notes: r.notes || '',
  }));

  // Hydrate Salary Slip Statuses
  const salarySlipStatuses: SalarySlipStatusRow[] = (slipRes.data || []).map((r) => ({
    id: r.id,
    employee_id: r.employee_id,
    month: Number(r.month),
    year: Number(r.year),
    status: r.status,
    payment_date: r.payment_date,
    payment_mode: r.payment_mode,
    other_deductions: Number(r.other_deductions || 0),
  }));

  // Group Stock & Billing Transactions by assignment_id
  const stockByAssign = new Map<string, StockTransaction[]>();
  (stockTxRes.data || []).forEach((r) => {
    const arr = stockByAssign.get(r.assignment_id) || [];
    arr.push({
      id: r.id,
      date: r.date,
      type: r.type,
      quantity: Number(r.quantity || 0),
      referenceNo: r.reference_no || '',
      vehicleNo: r.vehicle_no || undefined,
      notes: r.notes || '',
      balanceAfter: Number(r.balance_after || 0),
    });
    stockByAssign.set(r.assignment_id, arr);
  });

  const billingByAssign = new Map<string, BillingTransaction[]>();
  (billingTxRes.data || []).forEach((r) => {
    const arr = billingByAssign.get(r.assignment_id) || [];
    arr.push({
      id: r.id,
      date: r.date,
      type: r.type,
      amount: Number(r.amount || 0),
      referenceNo: r.reference_no || '',
      description: r.description || '',
      balanceAfter: Number(r.balance_after || 0),
    });
    billingByAssign.set(r.assignment_id, arr);
  });

  // Group Assignments by media_id
  const assignByMedia = new Map<string, MediaPartyAssignment[]>();
  (assignRes.data || []).forEach((r) => {
    const arr = assignByMedia.get(r.media_id) || [];
    arr.push({
      id: r.id,
      partyId: r.party_id,
      partyName: r.party_name,
      partyGstin: r.party_gstin || undefined,
      role: r.role,
      unit: r.unit,
      openingQuantity: Number(r.opening_quantity || 0),
      currentStock: Number(r.current_stock || 0),
      totalBilled: Number(r.total_billed || 0),
      totalPaid: Number(r.total_paid || 0),
      outstandingBalance: Number(r.outstanding_balance || 0),
      stockTransactions: stockByAssign.get(r.id) || [],
      billingTransactions: billingByAssign.get(r.id) || [],
    });
    assignByMedia.set(r.media_id, arr);
  });

  // Group Media by site_id
  const mediaBySite = new Map<string, MediaUnit[]>();
  (mediaRes.data || []).forEach((r) => {
    const arr = mediaBySite.get(r.site_id) || [];
    arr.push({
      id: r.id,
      siteId: r.site_id,
      siteName: r.site_name,
      partyId: r.party_id,
      partyName: r.party_name,
      name: r.name,
      code: r.code,
      type: r.type,
      dimensions: r.dimensions || '',
      facing: r.facing || '',
      illumination: r.illumination,
      monthlyRentalRate: Number(r.monthly_rental_rate || 0),
      status: r.status,
      multiParties: assignByMedia.get(r.id) || [],
    });
    mediaBySite.set(r.site_id, arr);
  });

  // Group Sites by party_id
  const sitesByParty = new Map<string, Site[]>();
  (sitesRes.data || []).forEach((r) => {
    const arr = sitesByParty.get(r.party_id) || [];
    arr.push({
      id: r.id,
      partyId: r.party_id,
      partyName: r.party_name,
      name: r.name,
      code: r.code,
      location: r.location || '',
      city: r.city || '',
      state: r.state || '',
      supervisor: r.supervisor || '',
      supervisorPhone: r.supervisor_phone || '',
      notes: r.notes || undefined,
      mediaUnits: mediaBySite.get(r.id) || [],
    });
    sitesByParty.set(r.party_id, arr);
  });

  // Hydrate Parties
  const parties: Party[] = (partiesRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    code: r.code,
    contactPerson: r.contact_person || '',
    phone: r.phone || '',
    email: r.email || '',
    address: r.address || '',
    city: r.city || '',
    state: r.state || '',
    stateCode: r.state_code || '',
    gstin: r.gstin || '',
    pan: r.pan || '',
    type: r.type,
    sites: sitesByParty.get(r.id) || [],
  }));

  // Hydrate Invoices
  const invoices: Invoice[] = (invRes.data || []).map((r) => ({
    id: r.id,
    invoiceNo: r.invoice_no,
    invoiceDate: r.invoice_date,
    dueDate: r.due_date,
    poNumber: r.po_number || undefined,
    partyId: r.party_id || '',
    partyName: r.party_name,
    partyAddress: r.party_address || '',
    partyCity: r.party_city || '',
    partyState: r.party_state || '',
    partyGstin: r.party_gstin || '',
    partyPan: r.party_pan || undefined,
    placeOfSupply: r.place_of_supply || '',
    isInterstate: Boolean(r.is_interstate),
    items: Array.isArray(r.items) ? r.items : [],
    subTotal: Number(r.sub_total || 0),
    totalCgst: Number(r.total_cgst || 0),
    totalSgst: Number(r.total_sgst || 0),
    totalIgst: Number(r.total_igst || 0),
    totalTax: Number(r.total_tax || 0),
    roundOff: Number(r.round_off || 0),
    grandTotal: Number(r.grand_total || 0),
    amountInWords: r.amount_in_words || '',
    notes: r.notes || '',
    status: r.status || 'Sent',
    paymentReceived: Number(r.payment_received || 0),
    balanceDue: Number(r.balance_due || 0),
    associatedSiteId: r.associated_site_id || undefined,
    associatedMediaId: r.associated_media_id || undefined,
  }));

  return {
    company,
    ptConfig,
    employees,
    attendance,
    salarySlipStatuses,
    parties,
    invoices,
  };
}

export async function saveCompanyProfileToDb(company: CompanyProfile, ptConfig: PTRuleConfig) {
  const db = requireClient();
  const { error } = await db.from('company_profiles').upsert({
    id: 'default',
    name: company.name,
    tagline: company.tagline,
    address: company.address,
    city: company.city,
    state: company.state,
    state_code: company.stateCode,
    pincode: company.pincode,
    gstin: company.gstin,
    pan: company.pan,
    cin: company.cin || '',
    phone: company.phone,
    email: company.email,
    website: company.website,
    bank_name: company.bankName,
    account_holder: company.accountHolder,
    account_no: company.accountNo,
    ifsc: company.ifsc,
    branch: company.branch,
    upi_id: company.upiId || '',
    letterhead_theme: company.letterheadTheme,
    authorized_signatory: company.authorizedSignatory,
    designation: company.designation,
    terms: company.terms,
    pt_config: ptConfig,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function insertEmployeeToDb(emp: Employee) {
  const db = requireClient();
  const { error } = await db.from('employees').insert({
    id: emp.id,
    code: emp.code,
    name: emp.name,
    designation: emp.designation,
    department: emp.department,
    base_salary: emp.baseSalary,
    allowances: emp.allowances,
    joining_date: emp.joiningDate,
    phone: emp.phone,
    email: emp.email,
    pan: emp.pan,
    bank_account: emp.bankAccount,
    ifsc: emp.ifsc,
    status: emp.status,
  });
  if (error) throw new Error(error.message);
}

export async function updateEmployeeInDb(id: string, patch: Partial<Employee>) {
  const db = requireClient();
  const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.code !== undefined) dbPatch.code = patch.code;
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.designation !== undefined) dbPatch.designation = patch.designation;
  if (patch.department !== undefined) dbPatch.department = patch.department;
  if (patch.baseSalary !== undefined) dbPatch.base_salary = patch.baseSalary;
  if (patch.allowances !== undefined) dbPatch.allowances = patch.allowances;
  if (patch.joiningDate !== undefined) dbPatch.joining_date = patch.joiningDate;
  if (patch.phone !== undefined) dbPatch.phone = patch.phone;
  if (patch.email !== undefined) dbPatch.email = patch.email;
  if (patch.pan !== undefined) dbPatch.pan = patch.pan;
  if (patch.bankAccount !== undefined) dbPatch.bank_account = patch.bankAccount;
  if (patch.ifsc !== undefined) dbPatch.ifsc = patch.ifsc;
  if (patch.status !== undefined) dbPatch.status = patch.status;

  const { error } = await db.from('employees').update(dbPatch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteEmployeeFromDb(id: string) {
  const db = requireClient();
  const { error } = await db.from('employees').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertAttendanceToDb(record: AttendanceRecord) {
  const db = requireClient();
  const { error } = await db.from('attendance_records').upsert(
    {
      id: record.id,
      employee_id: record.employeeId,
      date: record.date,
      status: record.status,
      overtime_hours: record.overtimeHours || 0,
      notes: record.notes || '',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'employee_id,date' }
  );
  if (error) throw new Error(error.message);
}

export async function upsertBulkAttendanceToDb(records: AttendanceRecord[]) {
  const db = requireClient();
  const rows = records.map((r) => ({
    id: r.id,
    employee_id: r.employeeId,
    date: r.date,
    status: r.status,
    overtime_hours: r.overtimeHours || 0,
    notes: r.notes || '',
    updated_at: new Date().toISOString(),
  }));
  const { error } = await db.from('attendance_records').upsert(rows, { onConflict: 'employee_id,date' });
  if (error) throw new Error(error.message);
}

export async function upsertSalarySlipStatusToDb(slip: SalarySlip) {
  const db = requireClient();
  const { error } = await db.from('salary_slip_records').upsert(
    {
      id: slip.id,
      employee_id: slip.employeeId,
      month: slip.month,
      year: slip.year,
      status: slip.status,
      payment_date: slip.paymentDate || null,
      payment_mode: slip.paymentMode || null,
      other_deductions: slip.otherDeductions || 0,
      net_salary: slip.netSalary,
      pt_deduction: slip.ptDeduction,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'employee_id,month,year' }
  );
  if (error) throw new Error(error.message);
}

export async function insertInvoiceToDb(inv: Invoice) {
  const db = requireClient();
  const { error } = await db.from('invoices').insert({
    id: inv.id,
    invoice_no: inv.invoiceNo,
    invoice_date: inv.invoiceDate,
    due_date: inv.dueDate,
    po_number: inv.poNumber || '',
    party_id: inv.partyId,
    party_name: inv.partyName,
    party_address: inv.partyAddress,
    party_city: inv.partyCity,
    party_state: inv.partyState,
    party_gstin: inv.partyGstin,
    party_pan: inv.partyPan || '',
    place_of_supply: inv.placeOfSupply,
    is_interstate: inv.isInterstate,
    items: inv.items,
    sub_total: inv.subTotal,
    total_cgst: inv.totalCgst,
    total_sgst: inv.totalSgst,
    total_igst: inv.totalIgst,
    total_tax: inv.totalTax,
    round_off: inv.roundOff,
    grand_total: inv.grandTotal,
    amount_in_words: inv.amountInWords,
    notes: inv.notes,
    status: inv.status,
    payment_received: inv.paymentReceived,
    balance_due: inv.balanceDue,
    associated_site_id: inv.associatedSiteId || '',
    associated_media_id: inv.associatedMediaId || '',
  });
  if (error) throw new Error(error.message);
}

export async function updateInvoiceInDb(id: string, patch: Partial<Invoice>) {
  const db = requireClient();
  const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.paymentReceived !== undefined) dbPatch.payment_received = patch.paymentReceived;
  if (patch.balanceDue !== undefined) dbPatch.balance_due = patch.balanceDue;
  if (patch.notes !== undefined) dbPatch.notes = patch.notes;
  if (patch.items !== undefined) dbPatch.items = patch.items;

  const { error } = await db.from('invoices').update(dbPatch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteInvoiceFromDb(id: string) {
  const db = requireClient();
  const { error } = await db.from('invoices').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertPartyToDb(party: Party) {
  const db = requireClient();
  const { error } = await db.from('parties').insert({
    id: party.id,
    name: party.name,
    code: party.code,
    contact_person: party.contactPerson,
    phone: party.phone,
    email: party.email,
    address: party.address,
    city: party.city,
    state: party.state,
    state_code: party.stateCode,
    gstin: party.gstin,
    pan: party.pan,
    type: party.type,
  });
  if (error) throw new Error(error.message);
}

export async function updatePartyInDb(id: string, patch: Partial<Party>) {
  const db = requireClient();
  const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.code !== undefined) dbPatch.code = patch.code;
  if (patch.contactPerson !== undefined) dbPatch.contact_person = patch.contactPerson;
  if (patch.phone !== undefined) dbPatch.phone = patch.phone;
  if (patch.email !== undefined) dbPatch.email = patch.email;
  if (patch.address !== undefined) dbPatch.address = patch.address;
  if (patch.city !== undefined) dbPatch.city = patch.city;
  if (patch.state !== undefined) dbPatch.state = patch.state;
  if (patch.stateCode !== undefined) dbPatch.state_code = patch.stateCode;
  if (patch.gstin !== undefined) dbPatch.gstin = patch.gstin;
  if (patch.pan !== undefined) dbPatch.pan = patch.pan;
  if (patch.type !== undefined) dbPatch.type = patch.type;

  const { error } = await db.from('parties').update(dbPatch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deletePartyFromDb(id: string) {
  const db = requireClient();
  const { error } = await db.from('parties').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertSiteToDb(site: Site) {
  const db = requireClient();
  const { error } = await db.from('sites').insert({
    id: site.id,
    party_id: site.partyId,
    party_name: site.partyName,
    name: site.name,
    code: site.code,
    location: site.location,
    city: site.city,
    state: site.state,
    supervisor: site.supervisor,
    supervisor_phone: site.supervisorPhone,
    notes: site.notes || '',
  });
  if (error) throw new Error(error.message);
}

export async function updateSiteInDb(id: string, patch: Partial<Site>) {
  const db = requireClient();
  const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.code !== undefined) dbPatch.code = patch.code;
  if (patch.location !== undefined) dbPatch.location = patch.location;
  if (patch.city !== undefined) dbPatch.city = patch.city;
  if (patch.state !== undefined) dbPatch.state = patch.state;
  if (patch.supervisor !== undefined) dbPatch.supervisor = patch.supervisor;
  if (patch.supervisorPhone !== undefined) dbPatch.supervisor_phone = patch.supervisorPhone;
  if (patch.notes !== undefined) dbPatch.notes = patch.notes;

  const { error } = await db.from('sites').update(dbPatch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteSiteFromDb(id: string) {
  const db = requireClient();
  const { error } = await db.from('sites').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertMediaToDb(media: MediaUnit) {
  const db = requireClient();
  const { error } = await db.from('media_units').insert({
    id: media.id,
    site_id: media.siteId,
    site_name: media.siteName,
    party_id: media.partyId,
    party_name: media.partyName,
    name: media.name,
    code: media.code,
    type: media.type,
    dimensions: media.dimensions,
    facing: media.facing,
    illumination: media.illumination,
    monthly_rental_rate: media.monthlyRentalRate,
    status: media.status,
  });
  if (error) throw new Error(error.message);
}

export async function updateMediaInDb(id: string, patch: Partial<MediaUnit>) {
  const db = requireClient();
  const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.code !== undefined) dbPatch.code = patch.code;
  if (patch.type !== undefined) dbPatch.type = patch.type;
  if (patch.dimensions !== undefined) dbPatch.dimensions = patch.dimensions;
  if (patch.facing !== undefined) dbPatch.facing = patch.facing;
  if (patch.illumination !== undefined) dbPatch.illumination = patch.illumination;
  if (patch.monthlyRentalRate !== undefined) dbPatch.monthly_rental_rate = patch.monthlyRentalRate;
  if (patch.status !== undefined) dbPatch.status = patch.status;

  const { error } = await db.from('media_units').update(dbPatch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteMediaFromDb(id: string) {
  const db = requireClient();
  const { error } = await db.from('media_units').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertMediaPartyAssignmentToDb(
  mediaId: string,
  assignment: MediaPartyAssignment
) {
  const db = requireClient();
  const { error: assignErr } = await db.from('media_party_assignments').insert({
    id: assignment.id,
    media_id: mediaId,
    party_id: assignment.partyId,
    party_name: assignment.partyName,
    party_gstin: assignment.partyGstin || '',
    role: assignment.role,
    unit: assignment.unit,
    opening_quantity: assignment.openingQuantity,
    current_stock: assignment.currentStock,
    total_billed: assignment.totalBilled,
    total_paid: assignment.totalPaid,
    outstanding_balance: assignment.outstandingBalance,
  });
  if (assignErr) throw new Error(assignErr.message);

  if (assignment.stockTransactions.length > 0) {
    const stk = assignment.stockTransactions[0];
    const { error: stkErr } = await db.from('stock_transactions').insert({
      id: stk.id,
      assignment_id: assignment.id,
      date: stk.date,
      type: stk.type,
      quantity: stk.quantity,
      reference_no: stk.referenceNo,
      vehicle_no: stk.vehicleNo || '',
      notes: stk.notes,
      balance_after: stk.balanceAfter,
    });
    if (stkErr) throw new Error(stkErr.message);
  }
}

export async function insertStockMovementToDb(
  assignmentId: string,
  newCurrentStock: number,
  txn: StockTransaction
) {
  const db = requireClient();
  const { error: txErr } = await db.from('stock_transactions').insert({
    id: txn.id,
    assignment_id: assignmentId,
    date: txn.date,
    type: txn.type,
    quantity: txn.quantity,
    reference_no: txn.referenceNo,
    vehicle_no: txn.vehicleNo || '',
    notes: txn.notes,
    balance_after: txn.balanceAfter,
  });
  if (txErr) throw new Error(txErr.message);

  const { error: updErr } = await db
    .from('media_party_assignments')
    .update({ current_stock: newCurrentStock, updated_at: new Date().toISOString() })
    .eq('id', assignmentId);
  if (updErr) throw new Error(updErr.message);
}

export async function insertBillingTransactionToDb(
  assignmentId: string,
  totals: { totalBilled: number; totalPaid: number; outstandingBalance: number },
  txn: BillingTransaction
) {
  const db = requireClient();
  const { error: txErr } = await db.from('billing_transactions').insert({
    id: txn.id,
    assignment_id: assignmentId,
    date: txn.date,
    type: txn.type,
    amount: txn.amount,
    reference_no: txn.referenceNo,
    description: txn.description,
    balance_after: txn.balanceAfter,
  });
  if (txErr) throw new Error(txErr.message);

  const { error: updErr } = await db
    .from('media_party_assignments')
    .update({
      total_billed: totals.totalBilled,
      total_paid: totals.totalPaid,
      outstanding_balance: totals.outstandingBalance,
      updated_at: new Date().toISOString(),
    })
    .eq('id', assignmentId);
  if (updErr) throw new Error(updErr.message);
}

export interface BackupPayload {
  version?: string;
  exportedAt?: string;
  company?: CompanyProfile;
  ptConfig?: PTRuleConfig;
  employees?: Employee[];
  attendance?: AttendanceRecord[];
  invoices?: Invoice[];
  parties?: Party[];
}

export async function restoreBackupToSupabase(payload: BackupPayload) {
  const db = requireClient();

  if (payload.company) {
    await saveCompanyProfileToDb(payload.company, payload.ptConfig || DEFAULT_PT_CONFIG);
  }

  if (Array.isArray(payload.employees) && payload.employees.length > 0) {
    const empRows = payload.employees.map((e) => ({
      id: e.id,
      code: e.code,
      name: e.name,
      designation: e.designation,
      department: e.department,
      base_salary: e.baseSalary,
      allowances: e.allowances,
      joining_date: e.joiningDate,
      phone: e.phone,
      email: e.email,
      pan: e.pan,
      bank_account: e.bankAccount,
      ifsc: e.ifsc,
      status: e.status,
    }));
    const { error } = await db.from('employees').upsert(empRows, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  }

  if (Array.isArray(payload.attendance) && payload.attendance.length > 0) {
    const attRows = payload.attendance.map((a) => ({
      id: a.id,
      employee_id: a.employeeId,
      date: a.date,
      status: a.status,
      overtime_hours: a.overtimeHours || 0,
      notes: a.notes || '',
    }));
    const { error } = await db
      .from('attendance_records')
      .upsert(attRows, { onConflict: 'employee_id,date' });
    if (error) throw new Error(error.message);
  }

  if (Array.isArray(payload.parties) && payload.parties.length > 0) {
    for (const p of payload.parties) {
      await db.from('parties').upsert({
        id: p.id,
        name: p.name,
        code: p.code,
        contact_person: p.contactPerson,
        phone: p.phone,
        email: p.email,
        address: p.address,
        city: p.city,
        state: p.state,
        state_code: p.stateCode,
        gstin: p.gstin,
        pan: p.pan,
        type: p.type,
      });

      for (const s of p.sites || []) {
        await db.from('sites').upsert({
          id: s.id,
          party_id: p.id,
          party_name: p.name,
          name: s.name,
          code: s.code,
          location: s.location,
          city: s.city,
          state: s.state,
          supervisor: s.supervisor,
          supervisor_phone: s.supervisorPhone,
          notes: s.notes || '',
        });

        for (const m of s.mediaUnits || []) {
          await db.from('media_units').upsert({
            id: m.id,
            site_id: s.id,
            site_name: s.name,
            party_id: p.id,
            party_name: p.name,
            name: m.name,
            code: m.code,
            type: m.type,
            dimensions: m.dimensions,
            facing: m.facing,
            illumination: m.illumination,
            monthly_rental_rate: m.monthlyRentalRate,
            status: m.status,
          });

          for (const a of m.multiParties || []) {
            await db.from('media_party_assignments').upsert({
              id: a.id,
              media_id: m.id,
              party_id: a.partyId,
              party_name: a.partyName,
              party_gstin: a.partyGstin || '',
              role: a.role,
              unit: a.unit,
              opening_quantity: a.openingQuantity,
              current_stock: a.currentStock,
              total_billed: a.totalBilled,
              total_paid: a.totalPaid,
              outstanding_balance: a.outstandingBalance,
            });

            if (a.stockTransactions?.length) {
              await db.from('stock_transactions').upsert(
                a.stockTransactions.map((stk) => ({
                  id: stk.id,
                  assignment_id: a.id,
                  date: stk.date,
                  type: stk.type,
                  quantity: stk.quantity,
                  reference_no: stk.referenceNo,
                  vehicle_no: stk.vehicleNo || '',
                  notes: stk.notes,
                  balance_after: stk.balanceAfter,
                }))
              );
            }

            if (a.billingTransactions?.length) {
              await db.from('billing_transactions').upsert(
                a.billingTransactions.map((bil) => ({
                  id: bil.id,
                  assignment_id: a.id,
                  date: bil.date,
                  type: bil.type,
                  amount: bil.amount,
                  reference_no: bil.referenceNo,
                  description: bil.description,
                  balance_after: bil.balanceAfter,
                }))
              );
            }
          }
        }
      }
    }
  }

  if (Array.isArray(payload.invoices) && payload.invoices.length > 0) {
    const invRows = payload.invoices.map((inv) => ({
      id: inv.id,
      invoice_no: inv.invoiceNo,
      invoice_date: inv.invoiceDate,
      due_date: inv.dueDate,
      po_number: inv.poNumber || '',
      party_id: inv.partyId,
      party_name: inv.partyName,
      party_address: inv.partyAddress,
      party_city: inv.partyCity,
      party_state: inv.partyState,
      party_gstin: inv.partyGstin,
      party_pan: inv.partyPan || '',
      place_of_supply: inv.placeOfSupply,
      is_interstate: inv.isInterstate,
      items: inv.items,
      sub_total: inv.subTotal,
      total_cgst: inv.totalCgst,
      total_sgst: inv.totalSgst,
      total_igst: inv.totalIgst,
      total_tax: inv.totalTax,
      round_off: inv.roundOff,
      grand_total: inv.grandTotal,
      amount_in_words: inv.amountInWords,
      notes: inv.notes,
      status: inv.status,
      payment_received: inv.paymentReceived,
      balance_due: inv.balanceDue,
      associated_site_id: inv.associatedSiteId || '',
      associated_media_id: inv.associatedMediaId || '',
    }));
    const { error } = await db.from('invoices').upsert(invRows, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  }
}
