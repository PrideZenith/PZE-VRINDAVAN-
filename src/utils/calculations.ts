import { PTRuleConfig, AttendanceRecord, Employee, InvoiceItem } from '../types';

export const DEFAULT_PT_CONFIG: PTRuleConfig = {
  state: 'Maharashtra / Standard Indian Slabs',
  regularMonths: [
    { min: 0, max: 7500, amount: 0 },
    { min: 7500.01, max: 10000, amount: 175 },
    { min: 10000.01, max: null, amount: 200 },
  ],
  febMonth: [
    { min: 0, max: 7500, amount: 0 },
    { min: 7500.01, max: 10000, amount: 175 },
    { min: 10000.01, max: null, amount: 300 },
  ],
};

/**
 * Calculates statutory Indian Professional Tax (PT).
 * Rule:
 * All months except Feb:
 *   - Salary <= 7,500 => PT 0
 *   - Salary > 7,500 and <= 10,000 => PT 175
 *   - Salary > 10,000 => PT 200
 * Feb Month:
 *   - Salary <= 7,500 => PT 0
 *   - Salary > 7,500 and <= 10,000 => PT 175
 *   - Salary > 10,000 => PT 300
 */
export function calculatePT(
  grossSalary: number,
  month: number, // 1 to 12 (2 = February)
  config: PTRuleConfig = DEFAULT_PT_CONFIG
): { amount: number; ruleApplied: string } {
  const isFeb = month === 2;
  const brackets = isFeb ? config.febMonth : config.regularMonths;

  for (const bracket of brackets) {
    const isAboveMin = grossSalary > bracket.min;
    const isBelowOrEqualMax = bracket.max === null || grossSalary <= bracket.max;

    if (isAboveMin && isBelowOrEqualMax) {
      const slabLabel = bracket.max === null 
        ? `> ₹${bracket.min.toLocaleString('en-IN')}` 
        : `₹${Math.floor(bracket.min + 1).toLocaleString('en-IN')} - ₹${bracket.max.toLocaleString('en-IN')}`;
      
      const ruleApplied = isFeb
        ? `Feb Slab (${slabLabel} → ₹${bracket.amount})`
        : `Regular Slab (${slabLabel} → ₹${bracket.amount})`;

      return {
        amount: bracket.amount,
        ruleApplied,
      };
    }
  }

  // Fallback defaults according to user prompt
  if (grossSalary > 10000) {
    return {
      amount: isFeb ? 300 : 200,
      ruleApplied: isFeb ? 'Feb Special (>₹10,000 → ₹300)' : 'Regular (>₹10,000 → ₹200)',
    };
  } else if (grossSalary > 7500) {
    return {
      amount: 175,
      ruleApplied: 'Standard (>₹7,500 to ₹10,000 → ₹175)',
    };
  }

  return { amount: 0, ruleApplied: 'Exempt (≤ ₹7,500 → ₹0)' };
}

/**
 * Returns total days in a given year and month (1-indexed, 1 = Jan, 2 = Feb)
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getMonthName(month: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month - 1] || 'Unknown';
}

/**
 * Calculates employee salary based on attendance for the month
 */
export function computeEmployeeSalary(
  employee: Employee,
  month: number,
  year: number,
  records: AttendanceRecord[],
  ptConfig: PTRuleConfig = DEFAULT_PT_CONFIG,
  otherDeductions: number = 0
) {
  const totalDays = getDaysInMonth(year, month);

  // Filter records for this employee in this month
  const monthStr = month.toString().padStart(2, '0');
  const monthPrefix = `${year}-${monthStr}`;
  const empRecords = records.filter(
    (r) => r.employeeId === employee.id && r.date.startsWith(monthPrefix)
  );

  let presentCount = 0;
  let halfDayCount = 0;
  let absentCount = 0;
  let paidLeaveCount = 0;
  let weekOffCount = 0;
  let totalOvertimeHours = 0;

  // Track recorded days
  const recordedDays = new Set<string>();

  empRecords.forEach((r) => {
    recordedDays.add(r.date);
    if (r.status === 'P') presentCount += 1;
    else if (r.status === 'HD') halfDayCount += 1;
    else if (r.status === 'A') absentCount += 1;
    else if (r.status === 'PL') paidLeaveCount += 1;
    else if (r.status === 'WO') weekOffCount += 1;

    if (r.overtimeHours && r.overtimeHours > 0) {
      totalOvertimeHours += r.overtimeHours;
    }
  });

  // Calculate default weekoffs if unrecorded Sundays
  for (let day = 1; day <= totalDays; day++) {
    const dayStr = `${monthPrefix}-${day.toString().padStart(2, '0')}`;
    if (!recordedDays.has(dayStr)) {
      const dateObj = new Date(year, month - 1, day);
      if (dateObj.getDay() === 0) {
        // Sunday default week off
        weekOffCount += 1;
      }
    }
  }

  // Calculate payable days: P (1.0), HD (0.5), PL (1.0), WO (1.0)
  const payableDays = presentCount + (halfDayCount * 0.5) + paidLeaveCount + weekOffCount;
  const effectivePayableDays = Math.min(totalDays, Math.max(0, payableDays));

  // Prorated Basic & Allowances
  const perDayBasic = employee.baseSalary / totalDays;
  const perDayAllowance = (employee.allowances || 0) / totalDays;

  const earnedBasic = Math.round(perDayBasic * effectivePayableDays);
  const earnedAllowances = Math.round(perDayAllowance * effectivePayableDays);

  // Hourly overtime rate: assuming 8-hour shift
  const hourlyRate = (perDayBasic / 8) * 1.5;
  const overtimePay = Math.round(totalOvertimeHours * hourlyRate);

  const grossSalary = earnedBasic + earnedAllowances + overtimePay;

  // Apply statutory PT deduction rule
  const ptResult = calculatePT(grossSalary, month, ptConfig);

  const netSalary = Math.max(0, grossSalary - ptResult.amount - otherDeductions);

  return {
    totalDays,
    presentCount,
    halfDayCount,
    absentCount,
    paidLeaveCount,
    weekOffCount,
    payableDays: effectivePayableDays,
    earnedBasic,
    earnedAllowances,
    overtimePay,
    grossSalary,
    ptDeduction: ptResult.amount,
    ptRuleApplied: ptResult.ruleApplied,
    otherDeductions,
    netSalary,
  };
}

/**
 * Calculates item and invoice GST values for Intrastate (CGST+SGST) vs Interstate (IGST)
 */
export function calculateGSTValues(
  items: Omit<InvoiceItem, 'cgstAmount' | 'sgstAmount' | 'igstAmount' | 'taxableAmount' | 'totalAmount'>[],
  isInterstate: boolean
) {
  let subTotal = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  const calculatedItems: InvoiceItem[] = items.map((item, index) => {
    const rawAmount = item.quantity * item.rate;
    const discountAmount = item.discount ? Math.min(rawAmount, item.discount) : 0;
    const taxableAmount = Math.max(0, rawAmount - discountAmount);
    subTotal += taxableAmount;

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (item.gstRate > 0) {
      if (isInterstate) {
        // Interstate: IGST only
        igstAmount = Number(((taxableAmount * item.gstRate) / 100).toFixed(2));
        totalIgst += igstAmount;
      } else {
        // Intrastate: CGST 50% + SGST 50%
        const halfRate = item.gstRate / 2;
        cgstAmount = Number(((taxableAmount * halfRate) / 100).toFixed(2));
        sgstAmount = Number(((taxableAmount * halfRate) / 100).toFixed(2));
        totalCgst += cgstAmount;
        totalSgst += sgstAmount;
      }
    }

    const totalAmount = Number((taxableAmount + cgstAmount + sgstAmount + igstAmount).toFixed(2));

    return {
      ...item,
      id: item.id || `item-${index + 1}`,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      totalAmount,
    };
  });

  const totalTax = Number((totalCgst + totalSgst + totalIgst).toFixed(2));
  const unroundedTotal = subTotal + totalTax;
  const grandTotal = Math.round(unroundedTotal);
  const roundOff = Number((grandTotal - unroundedTotal).toFixed(2));

  return {
    items: calculatedItems,
    subTotal: Number(subTotal.toFixed(2)),
    totalCgst: Number(totalCgst.toFixed(2)),
    totalSgst: Number(totalSgst.toFixed(2)),
    totalIgst: Number(totalIgst.toFixed(2)),
    totalTax,
    roundOff,
    grandTotal,
    amountInWords: numberToIndianWords(grandTotal),
  };
}

/**
 * Converts numbers into standard Indian Rupee currency words
 */
export function numberToIndianWords(num: number): string {
  if (isNaN(num) || num <= 0) return 'Rupees Zero Only';

  const single = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const double = [
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
    'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertTwoDigits(n: number): string {
    if (n === 0) return '';
    if (n < 10) return single[n];
    if (n < 20) return double[n - 10];
    const unit = n % 10;
    return `${tens[Math.floor(n / 10)]}${unit ? ' ' + single[unit] : ''}`;
  }

  function convertThreeDigits(n: number): string {
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    let str = '';
    if (hundred > 0) {
      str += `${single[hundred]} Hundred`;
      if (rest > 0) str += ' and ';
    }
    if (rest > 0) {
      str += convertTwoDigits(rest);
    }
    return str;
  }

  const integerPart = Math.floor(num);
  let crore = Math.floor(integerPart / 10000000);
  let lakh = Math.floor((integerPart % 10000000) / 100000);
  let thousand = Math.floor((integerPart % 100000) / 1000);
  let remainder = integerPart % 1000;

  const parts: string[] = [];

  if (crore > 0) parts.push(`${convertTwoDigits(crore)} Crore`);
  if (lakh > 0) parts.push(`${convertTwoDigits(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${convertTwoDigits(thousand)} Thousand`);
  if (remainder > 0) parts.push(convertThreeDigits(remainder));

  return `Rupees ${parts.join(' ')} Only`;
}

/**
 * Formats a number as Indian Rupee (INR) currency representation
 */
export function formatINR(val: number): string {
  if (isNaN(val)) return '₹0.00';
  return '₹ ' + val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
