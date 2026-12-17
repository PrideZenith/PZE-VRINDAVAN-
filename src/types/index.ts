export type AttendanceStatus = 'P' | 'A' | 'HD' | 'PL' | 'WO'; // Present, Absent, Half Day (0.5), Paid Leave (1.0), Week Off (1.0)

export interface CompanyProfile {
  name: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  pincode: string;
  gstin: string;
  pan: string;
  cin?: string;
  phone: string;
  email: string;
  website: string;
  bankName: string;
  accountHolder: string;
  accountNo: string;
  ifsc: string;
  branch: string;
  upiId?: string;
  letterheadTheme: 'corporate' | 'modern' | 'minimal' | 'executive';
  authorizedSignatory: string;
  designation: string;
  terms: string[];
}

export interface PTRuleBracket {
  min: number;
  max: number | null; // null means and above
  amount: number;
}

export interface PTRuleConfig {
  regularMonths: PTRuleBracket[];
  febMonth: PTRuleBracket[];
  state: string;
}

export interface Employee {
  id: string;
  code: string;
  name: string;
  designation: string;
  department: string;
  baseSalary: number;
  allowances: number;
  joiningDate: string;
  phone: string;
  email: string;
  pan: string;
  bankAccount: string;
  ifsc: string;
  status: 'active' | 'inactive';
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  overtimeHours?: number;
  notes?: string;
}

export interface SalarySlip {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  designation: string;
  department: string;
  pan: string;
  bankAccount: string;
  ifsc: string;
  month: number; // 1 = Jan, 2 = Feb, etc.
  monthName: string;
  year: number;
  totalDaysInMonth: number;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  paidLeaves: number;
  weekOffs: number;
  payableDays: number;
  baseSalary: number;
  earnedBasic: number;
  earnedAllowances: number;
  overtimePay: number;
  grossSalary: number;
  ptDeduction: number;
  ptRuleApplied: string;
  otherDeductions: number;
  netSalary: number;
  status: 'Draft' | 'Approved' | 'Paid';
  paymentDate?: string;
  paymentMode?: string;
  generatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  hsnSac: string;
  quantity: number;
  unit: string;
  rate: number;
  discount: number; // amount or percent
  taxableAmount: number;
  gstRate: number; // e.g. 18, 12, 5
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  poNumber?: string;
  partyId: string;
  partyName: string;
  partyAddress: string;
  partyCity: string;
  partyState: string;
  partyGstin: string;
  partyPan?: string;
  placeOfSupply: string;
  isInterstate: boolean;
  items: InvoiceItem[];
  subTotal: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
  amountInWords: string;
  notes: string;
  status: 'Draft' | 'Sent' | 'Paid' | 'Cancelled';
  paymentReceived: number;
  balanceDue: number;
  associatedSiteId?: string;
  associatedMediaId?: string;
}

export interface StockTransaction {
  id: string;
  date: string;
  type: 'Inward' | 'Outward' | 'Adjustment';
  quantity: number;
  referenceNo: string;
  vehicleNo?: string;
  notes: string;
  balanceAfter: number;
}

export interface BillingTransaction {
  id: string;
  date: string;
  type: 'Invoice' | 'Payment' | 'Credit' | 'Debit';
  amount: number;
  referenceNo: string;
  description: string;
  balanceAfter: number;
}

export interface MediaPartyAssignment {
  id: string;
  partyId: string;
  partyName: string;
  partyGstin?: string;
  role: 'Advertiser' | 'Agency' | 'Sub-Vendor' | 'Co-Owner';
  unit: string; // e.g., 'Sheets', 'Flex Sq.Ft', 'Units', 'Display Slots', 'Rolls'
  openingQuantity: number;
  currentStock: number;
  stockTransactions: StockTransaction[];
  billingTransactions: BillingTransaction[];
  totalBilled: number;
  totalPaid: number;
  outstandingBalance: number;
}

export interface MediaUnit {
  id: string;
  siteId: string;
  siteName: string;
  partyId: string; // Parent party
  partyName: string;
  name: string;
  code: string;
  type: 'Hoarding' | 'Digital LED' | 'Unipole' | 'Gantry' | 'Transit' | 'Kiosk' | 'Display Board' | 'Wall Wrap';
  dimensions: string; // e.g., '40ft x 20ft'
  facing: string; // e.g., 'Towards City Center', 'North-Facing Flyover'
  illumination: 'Frontlit' | 'Backlit' | 'Digital / LED' | 'Non-lit';
  monthlyRentalRate: number;
  status: 'Occupied' | 'Available' | 'Maintenance';
  multiParties: MediaPartyAssignment[];
}

export interface Site {
  id: string;
  partyId: string; // Parent Party
  partyName: string;
  name: string;
  code: string;
  location: string;
  city: string;
  state: string;
  supervisor: string;
  supervisorPhone: string;
  notes?: string;
  mediaUnits: MediaUnit[];
}

export interface Party {
  id: string;
  name: string;
  code: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  gstin: string;
  pan: string;
  type: 'Client' | 'Agency' | 'Vendor' | 'Partner';
  sites: Site[];
}
