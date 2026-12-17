import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  CompanyProfile,
  Employee,
  AttendanceRecord,
  SalarySlip,
  PTRuleConfig,
  Invoice,
  Party,
  Site,
  MediaUnit,
  MediaPartyAssignment,
  StockTransaction,
  BillingTransaction,
} from '../types';
import {
  DEFAULT_PT_CONFIG,
  computeEmployeeSalary,
  getMonthName,
} from '../utils/calculations';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  EMPTY_COMPANY_PROFILE,
  SalarySlipStatusRow,
  fetchAllErpData,
  saveCompanyProfileToDb,
  insertEmployeeToDb,
  updateEmployeeInDb,
  deleteEmployeeFromDb,
  upsertAttendanceToDb,
  upsertBulkAttendanceToDb,
  upsertSalarySlipStatusToDb,
  insertInvoiceToDb,
  updateInvoiceInDb,
  deleteInvoiceFromDb,
  insertPartyToDb,
  updatePartyInDb,
  deletePartyFromDb,
  insertSiteToDb,
  updateSiteInDb,
  deleteSiteFromDb,
  insertMediaToDb,
  updateMediaInDb,
  deleteMediaFromDb,
  insertMediaPartyAssignmentToDb,
  insertStockMovementToDb,
  insertBillingTransactionToDb,
  restoreBackupToSupabase,
} from '../services/supabaseDb';

interface BizContextType {
  isSupabaseMode: boolean;
  isLoading: boolean;
  dbError: string | null;
  clearDbError: () => void;
  refreshFromDatabase: () => Promise<void>;
  userEmail: string | null;
  signOut: () => Promise<void>;

  company: CompanyProfile;
  updateCompany: (profile: Partial<CompanyProfile>) => Promise<void>;
  ptConfig: PTRuleConfig;
  updatePTConfig: (config: PTRuleConfig) => Promise<void>;
  resetPTConfig: () => Promise<void>;

  // Employees & Attendance
  employees: Employee[];
  addEmployee: (emp: Omit<Employee, 'id'>) => Promise<void>;
  updateEmployee: (id: string, emp: Partial<Employee>) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;

  attendance: AttendanceRecord[];
  markAttendance: (
    employeeId: string,
    date: string,
    status: AttendanceRecord['status'],
    overtimeHours?: number,
    notes?: string
  ) => Promise<void>;
  bulkMarkAttendance: (
    date: string,
    records: { employeeId: string; status: AttendanceRecord['status'] }[]
  ) => Promise<void>;

  // Payroll
  selectedMonth: number;
  setSelectedMonth: (month: number) => void;
  selectedYear: number;
  setSelectedYear: (year: number) => void;
  generateMonthlySalarySlips: (month?: number, year?: number) => SalarySlip[];
  salarySlips: SalarySlip[];
  updateSalarySlipStatus: (
    id: string,
    status: SalarySlip['status'],
    paymentDate?: string,
    paymentMode?: string
  ) => Promise<void>;

  // Invoices
  invoices: Invoice[];
  createInvoice: (inv: Omit<Invoice, 'id'>) => Promise<Invoice>;
  updateInvoice: (id: string, inv: Partial<Invoice>) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;

  // Multi-party Site & Media Hierarchy
  parties: Party[];
  addParty: (party: Omit<Party, 'id' | 'sites'>) => Promise<Party>;
  updateParty: (id: string, party: Partial<Party>) => Promise<void>;
  deleteParty: (id: string) => Promise<void>;

  addSiteToParty: (
    partyId: string,
    site: Omit<Site, 'id' | 'partyId' | 'partyName' | 'mediaUnits'>
  ) => Promise<Site>;
  updateSite: (partyId: string, siteId: string, site: Partial<Site>) => Promise<void>;
  deleteSite: (partyId: string, siteId: string) => Promise<void>;

  addMediaToSite: (
    partyId: string,
    siteId: string,
    media: Omit<MediaUnit, 'id' | 'siteId' | 'siteName' | 'partyId' | 'partyName' | 'multiParties'>
  ) => Promise<MediaUnit>;
  updateMedia: (
    partyId: string,
    siteId: string,
    mediaId: string,
    media: Partial<MediaUnit>
  ) => Promise<void>;
  deleteMedia: (partyId: string, siteId: string, mediaId: string) => Promise<void>;

  // Multi-Party on Media (Stock & Billing)
  assignPartyToMedia: (
    partyId: string,
    siteId: string,
    mediaId: string,
    assignment: {
      partyId: string;
      partyName: string;
      partyGstin?: string;
      role: MediaPartyAssignment['role'];
      unit: string;
      openingQuantity: number;
    }
  ) => Promise<void>;
  recordStockMovement: (
    parentPartyId: string,
    siteId: string,
    mediaId: string,
    assignedPartyId: string,
    movement: {
      type: StockTransaction['type'];
      quantity: number;
      referenceNo: string;
      notes: string;
      date?: string;
    }
  ) => Promise<void>;
  recordBillingTransaction: (
    parentPartyId: string,
    siteId: string,
    mediaId: string,
    assignedPartyId: string,
    txn: {
      type: BillingTransaction['type'];
      amount: number;
      referenceNo: string;
      description: string;
      date?: string;
    }
  ) => Promise<void>;

  // Data management
  exportDataJSON: () => string;
  importDataJSON: (jsonStr: string) => Promise<boolean>;
}

const BizContext = createContext<BizContextType | null>(null);

export const BizProvider: React.FC<{
  children: React.ReactNode;
  userEmail: string | null;
  onSignOut: () => Promise<void>;
}> = ({ children, userEmail, onSignOut }) => {
  const isSupabaseMode = isSupabaseConfigured && Boolean(supabase);

  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseMode);
  const [dbError, setDbError] = useState<string | null>(null);

  const [company, setCompany] = useState<CompanyProfile>({ ...EMPTY_COMPANY_PROFILE });
  const [ptConfig, setPtConfig] = useState<PTRuleConfig>(DEFAULT_PT_CONFIG);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [slipStatuses, setSlipStatuses] = useState<SalarySlipStatusRow[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [parties, setParties] = useState<Party[]>([]);

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [salarySlips, setSalarySlips] = useState<SalarySlip[]>([]);

  const clearDbError = () => setDbError(null);

  const refreshFromDatabase = useCallback(async () => {
    if (!isSupabaseMode) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setDbError(null);
    try {
      const data = await fetchAllErpData();
      setCompany(data.company);
      setPtConfig(data.ptConfig);
      setEmployees(data.employees);
      setAttendance(data.attendance);
      setSlipStatuses(data.salarySlipStatuses);
      setParties(data.parties);
      setInvoices(data.invoices);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to load records from Supabase.';
      setDbError(message);
    } finally {
      setIsLoading(false);
    }
  }, [isSupabaseMode]);

  useEffect(() => {
    if (isSupabaseMode && userEmail) {
      void refreshFromDatabase();
    } else if (!isSupabaseMode) {
      setIsLoading(false);
    }
  }, [isSupabaseMode, userEmail, refreshFromDatabase]);

  // Recompute salary slips whenever payroll inputs or persisted slip statuses change
  useEffect(() => {
    const slips = employees.map((emp) => {
      const savedStatus = slipStatuses.find(
        (s) => s.employee_id === emp.id && s.month === selectedMonth && s.year === selectedYear
      );
      const otherDeductions = savedStatus?.other_deductions || 0;
      const metrics = computeEmployeeSalary(
        emp,
        selectedMonth,
        selectedYear,
        attendance,
        ptConfig,
        otherDeductions
      );
      return {
        id: `slip-${selectedYear}-${selectedMonth}-${emp.id}`,
        employeeId: emp.id,
        employeeCode: emp.code,
        employeeName: emp.name,
        designation: emp.designation,
        department: emp.department,
        pan: emp.pan,
        bankAccount: emp.bankAccount,
        ifsc: emp.ifsc,
        month: selectedMonth,
        monthName: getMonthName(selectedMonth),
        year: selectedYear,
        totalDaysInMonth: metrics.totalDays,
        presentDays: metrics.presentCount,
        halfDays: metrics.halfDayCount,
        absentDays: metrics.absentCount,
        paidLeaves: metrics.paidLeaveCount,
        weekOffs: metrics.weekOffCount,
        payableDays: metrics.payableDays,
        baseSalary: emp.baseSalary,
        earnedBasic: metrics.earnedBasic,
        earnedAllowances: metrics.earnedAllowances,
        overtimePay: metrics.overtimePay,
        grossSalary: metrics.grossSalary,
        ptDeduction: metrics.ptDeduction,
        ptRuleApplied: metrics.ptRuleApplied,
        otherDeductions: metrics.otherDeductions,
        netSalary: metrics.netSalary,
        status: savedStatus?.status || ('Draft' as const),
        paymentDate: savedStatus?.payment_date || undefined,
        paymentMode: savedStatus?.payment_mode || undefined,
        generatedAt: new Date().toISOString(),
      };
    });
    setSalarySlips(slips);
  }, [employees, attendance, selectedMonth, selectedYear, ptConfig, slipStatuses]);

  const handleError = (err: unknown) => {
    const msg = err instanceof Error ? err.message : 'Database operation failed.';
    setDbError(msg);
    throw err;
  };

  const updateCompany = async (profile: Partial<CompanyProfile>) => {
    const nextCompany = { ...company, ...profile };
    setCompany(nextCompany);
    if (isSupabaseMode) {
      try {
        await saveCompanyProfileToDb(nextCompany, ptConfig);
      } catch (err) {
        handleError(err);
      }
    }
  };

  const updatePTConfig = async (config: PTRuleConfig) => {
    setPtConfig(config);
    if (isSupabaseMode) {
      try {
        await saveCompanyProfileToDb(company, config);
      } catch (err) {
        handleError(err);
      }
    }
  };

  const resetPTConfig = async () => {
    await updatePTConfig(DEFAULT_PT_CONFIG);
  };

  const addEmployee = async (emp: Omit<Employee, 'id'>) => {
    const newEmp: Employee = {
      ...emp,
      id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    if (isSupabaseMode) {
      try {
        await insertEmployeeToDb(newEmp);
      } catch (err) {
        handleError(err);
      }
    }
    setEmployees((prev) => [...prev, newEmp]);
  };

  const updateEmployee = async (id: string, emp: Partial<Employee>) => {
    if (isSupabaseMode) {
      try {
        await updateEmployeeInDb(id, emp);
      } catch (err) {
        handleError(err);
      }
    }
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...emp } : e)));
  };

  const deleteEmployee = async (id: string) => {
    if (isSupabaseMode) {
      try {
        await deleteEmployeeFromDb(id);
      } catch (err) {
        handleError(err);
      }
    }
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  const markAttendance = async (
    employeeId: string,
    date: string,
    status: AttendanceRecord['status'],
    overtimeHours?: number,
    notes?: string
  ) => {
    const existing = attendance.find((r) => r.employeeId === employeeId && r.date === date);
    const updatedRecord: AttendanceRecord = existing
      ? {
          ...existing,
          status,
          overtimeHours: overtimeHours !== undefined ? overtimeHours : existing.overtimeHours,
          notes: notes !== undefined ? notes : existing.notes,
        }
      : {
          id: `att-${date}-${employeeId}`,
          employeeId,
          date,
          status,
          overtimeHours: overtimeHours || 0,
          notes: notes || '',
        };

    if (isSupabaseMode) {
      try {
        await upsertAttendanceToDb(updatedRecord);
      } catch (err) {
        handleError(err);
      }
    }

    setAttendance((prev) => {
      const idx = prev.findIndex((r) => r.employeeId === employeeId && r.date === date);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updatedRecord;
        return copy;
      }
      return [...prev, updatedRecord];
    });
  };

  const bulkMarkAttendance = async (
    date: string,
    records: { employeeId: string; status: AttendanceRecord['status'] }[]
  ) => {
    const nextRecords: AttendanceRecord[] = records.map((r) => {
      const existing = attendance.find((a) => a.employeeId === r.employeeId && a.date === date);
      return existing
        ? { ...existing, status: r.status }
        : {
            id: `att-${date}-${r.employeeId}`,
            employeeId: r.employeeId,
            date,
            status: r.status,
            overtimeHours: 0,
            notes: '',
          };
    });

    if (isSupabaseMode) {
      try {
        await upsertBulkAttendanceToDb(nextRecords);
      } catch (err) {
        handleError(err);
      }
    }

    setAttendance((prev) => {
      const map = new Map(prev.map((item) => [`${item.employeeId}::${item.date}`, item]));
      nextRecords.forEach((nr) => map.set(`${nr.employeeId}::${nr.date}`, nr));
      return Array.from(map.values());
    });
  };

  const generateMonthlySalarySlips = (month = selectedMonth, year = selectedYear) => {
    return employees.map((emp) => {
      const savedStatus = slipStatuses.find(
        (s) => s.employee_id === emp.id && s.month === month && s.year === year
      );
      const metrics = computeEmployeeSalary(
        emp,
        month,
        year,
        attendance,
        ptConfig,
        savedStatus?.other_deductions || 0
      );
      return {
        id: `slip-${year}-${month}-${emp.id}`,
        employeeId: emp.id,
        employeeCode: emp.code,
        employeeName: emp.name,
        designation: emp.designation,
        department: emp.department,
        pan: emp.pan,
        bankAccount: emp.bankAccount,
        ifsc: emp.ifsc,
        month,
        monthName: getMonthName(month),
        year,
        totalDaysInMonth: metrics.totalDays,
        presentDays: metrics.presentCount,
        halfDays: metrics.halfDayCount,
        absentDays: metrics.absentCount,
        paidLeaves: metrics.paidLeaveCount,
        weekOffs: metrics.weekOffCount,
        payableDays: metrics.payableDays,
        baseSalary: emp.baseSalary,
        earnedBasic: metrics.earnedBasic,
        earnedAllowances: metrics.earnedAllowances,
        overtimePay: metrics.overtimePay,
        grossSalary: metrics.grossSalary,
        ptDeduction: metrics.ptDeduction,
        ptRuleApplied: metrics.ptRuleApplied,
        otherDeductions: metrics.otherDeductions,
        netSalary: metrics.netSalary,
        status: savedStatus?.status || ('Draft' as const),
        paymentDate: savedStatus?.payment_date || undefined,
        paymentMode: savedStatus?.payment_mode || undefined,
        generatedAt: new Date().toISOString(),
      };
    });
  };

  const updateSalarySlipStatus = async (
    id: string,
    status: SalarySlip['status'],
    paymentDate?: string,
    paymentMode?: string
  ) => {
    const targetSlip = salarySlips.find((s) => s.id === id);
    if (!targetSlip) return;

    const updatedSlip: SalarySlip = {
      ...targetSlip,
      status,
      paymentDate,
      paymentMode,
    };

    if (isSupabaseMode) {
      try {
        await upsertSalarySlipStatusToDb(updatedSlip);
      } catch (err) {
        handleError(err);
      }
    }

    setSlipStatuses((prev) => {
      const idx = prev.findIndex(
        (s) =>
          s.employee_id === targetSlip.employeeId &&
          s.month === targetSlip.month &&
          s.year === targetSlip.year
      );
      const nextRow: SalarySlipStatusRow = {
        id: targetSlip.id,
        employee_id: targetSlip.employeeId,
        month: targetSlip.month,
        year: targetSlip.year,
        status,
        payment_date: paymentDate || null,
        payment_mode: paymentMode || null,
        other_deductions: targetSlip.otherDeductions || 0,
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextRow;
        return copy;
      }
      return [...prev, nextRow];
    });
  };

  // Invoices
  const createInvoice = async (inv: Omit<Invoice, 'id'>): Promise<Invoice> => {
    const newInvoice: Invoice = {
      ...inv,
      id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    if (isSupabaseMode) {
      try {
        await insertInvoiceToDb(newInvoice);
      } catch (err) {
        handleError(err);
      }
    }
    setInvoices((prev) => [newInvoice, ...prev]);
    return newInvoice;
  };

  const updateInvoice = async (id: string, inv: Partial<Invoice>) => {
    if (isSupabaseMode) {
      try {
        await updateInvoiceInDb(id, inv);
      } catch (err) {
        handleError(err);
      }
    }
    setInvoices((prev) => prev.map((item) => (item.id === id ? { ...item, ...inv } : item)));
  };

  const deleteInvoice = async (id: string) => {
    if (isSupabaseMode) {
      try {
        await deleteInvoiceFromDb(id);
      } catch (err) {
        handleError(err);
      }
    }
    setInvoices((prev) => prev.filter((item) => item.id !== id));
  };

  // Party ➔ Site ➔ Media hierarchy
  const addParty = async (party: Omit<Party, 'id' | 'sites'>): Promise<Party> => {
    const newParty: Party = {
      ...party,
      id: `pty-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sites: [],
    };
    if (isSupabaseMode) {
      try {
        await insertPartyToDb(newParty);
      } catch (err) {
        handleError(err);
      }
    }
    setParties((prev) => [...prev, newParty]);
    return newParty;
  };

  const updateParty = async (id: string, party: Partial<Party>) => {
    if (isSupabaseMode) {
      try {
        await updatePartyInDb(id, party);
      } catch (err) {
        handleError(err);
      }
    }
    setParties((prev) => prev.map((p) => (p.id === id ? { ...p, ...party } : p)));
  };

  const deleteParty = async (id: string) => {
    if (isSupabaseMode) {
      try {
        await deletePartyFromDb(id);
      } catch (err) {
        handleError(err);
      }
    }
    setParties((prev) => prev.filter((p) => p.id !== id));
  };

  const addSiteToParty = async (
    partyId: string,
    site: Omit<Site, 'id' | 'partyId' | 'partyName' | 'mediaUnits'>
  ): Promise<Site> => {
    const targetParty = parties.find((p) => p.id === partyId);
    const newSite: Site = {
      ...site,
      id: `ste-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      partyId,
      partyName: targetParty ? targetParty.name : '',
      mediaUnits: [],
    };

    if (isSupabaseMode) {
      try {
        await insertSiteToDb(newSite);
      } catch (err) {
        handleError(err);
      }
    }

    setParties((prev) =>
      prev.map((p) => {
        if (p.id === partyId) {
          return { ...p, sites: [...p.sites, newSite] };
        }
        return p;
      })
    );

    return newSite;
  };

  const updateSite = async (partyId: string, siteId: string, site: Partial<Site>) => {
    if (isSupabaseMode) {
      try {
        await updateSiteInDb(siteId, site);
      } catch (err) {
        handleError(err);
      }
    }
    setParties((prev) =>
      prev.map((p) => {
        if (p.id === partyId) {
          return {
            ...p,
            sites: p.sites.map((s) => (s.id === siteId ? { ...s, ...site } : s)),
          };
        }
        return p;
      })
    );
  };

  const deleteSite = async (partyId: string, siteId: string) => {
    if (isSupabaseMode) {
      try {
        await deleteSiteFromDb(siteId);
      } catch (err) {
        handleError(err);
      }
    }
    setParties((prev) =>
      prev.map((p) => {
        if (p.id === partyId) {
          return {
            ...p,
            sites: p.sites.filter((s) => s.id !== siteId),
          };
        }
        return p;
      })
    );
  };

  const addMediaToSite = async (
    partyId: string,
    siteId: string,
    media: Omit<MediaUnit, 'id' | 'siteId' | 'siteName' | 'partyId' | 'partyName' | 'multiParties'>
  ): Promise<MediaUnit> => {
    let siteName = '';
    const party = parties.find((p) => p.id === partyId);
    if (party) {
      const site = party.sites.find((s) => s.id === siteId);
      if (site) siteName = site.name;
    }

    const newMedia: MediaUnit = {
      ...media,
      id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      siteId,
      siteName,
      partyId,
      partyName: party?.name || '',
      multiParties: [],
    };

    if (isSupabaseMode) {
      try {
        await insertMediaToDb(newMedia);
      } catch (err) {
        handleError(err);
      }
    }

    setParties((prev) =>
      prev.map((p) => {
        if (p.id === partyId) {
          return {
            ...p,
            sites: p.sites.map((s) => {
              if (s.id === siteId) {
                return {
                  ...s,
                  mediaUnits: [...s.mediaUnits, newMedia],
                };
              }
              return s;
            }),
          };
        }
        return p;
      })
    );

    return newMedia;
  };

  const updateMedia = async (
    partyId: string,
    siteId: string,
    mediaId: string,
    media: Partial<MediaUnit>
  ) => {
    if (isSupabaseMode) {
      try {
        await updateMediaInDb(mediaId, media);
      } catch (err) {
        handleError(err);
      }
    }
    setParties((prev) =>
      prev.map((p) => {
        if (p.id === partyId) {
          return {
            ...p,
            sites: p.sites.map((s) => {
              if (s.id === siteId) {
                return {
                  ...s,
                  mediaUnits: s.mediaUnits.map((m) => (m.id === mediaId ? { ...m, ...media } : m)),
                };
              }
              return s;
            }),
          };
        }
        return p;
      })
    );
  };

  const deleteMedia = async (partyId: string, siteId: string, mediaId: string) => {
    if (isSupabaseMode) {
      try {
        await deleteMediaFromDb(mediaId);
      } catch (err) {
        handleError(err);
      }
    }
    setParties((prev) =>
      prev.map((p) => {
        if (p.id === partyId) {
          return {
            ...p,
            sites: p.sites.map((s) => {
              if (s.id === siteId) {
                return {
                  ...s,
                  mediaUnits: s.mediaUnits.filter((m) => m.id !== mediaId),
                };
              }
              return s;
            }),
          };
        }
        return p;
      })
    );
  };

  const assignPartyToMedia = async (
    parentPartyId: string,
    siteId: string,
    mediaId: string,
    assignment: {
      partyId: string;
      partyName: string;
      partyGstin?: string;
      role: MediaPartyAssignment['role'];
      unit: string;
      openingQuantity: number;
    }
  ) => {
    const nowId = Date.now();
    const newAssignment: MediaPartyAssignment = {
      id: `mpa-${nowId}-${Math.random().toString(36).slice(2, 6)}`,
      partyId: assignment.partyId,
      partyName: assignment.partyName,
      partyGstin: assignment.partyGstin,
      role: assignment.role,
      unit: assignment.unit,
      openingQuantity: assignment.openingQuantity,
      currentStock: assignment.openingQuantity,
      stockTransactions: [
        {
          id: `stk-init-${nowId}`,
          date: new Date().toISOString().split('T')[0],
          type: 'Inward',
          quantity: assignment.openingQuantity,
          referenceNo: 'OPENING-STOCK',
          notes: 'Initial recorded opening stock balance',
          balanceAfter: assignment.openingQuantity,
        },
      ],
      billingTransactions: [],
      totalBilled: 0,
      totalPaid: 0,
      outstandingBalance: 0,
    };

    if (isSupabaseMode) {
      try {
        await insertMediaPartyAssignmentToDb(mediaId, newAssignment);
      } catch (err) {
        handleError(err);
      }
    }

    setParties((prev) =>
      prev.map((p) => {
        if (p.id === parentPartyId) {
          return {
            ...p,
            sites: p.sites.map((s) => {
              if (s.id === siteId) {
                return {
                  ...s,
                  mediaUnits: s.mediaUnits.map((m) => {
                    if (m.id === mediaId) {
                      return {
                        ...m,
                        multiParties: [...m.multiParties, newAssignment],
                      };
                    }
                    return m;
                  }),
                };
              }
              return s;
            }),
          };
        }
        return p;
      })
    );
  };

  const recordStockMovement = async (
    parentPartyId: string,
    siteId: string,
    mediaId: string,
    assignedPartyId: string,
    movement: {
      type: StockTransaction['type'];
      quantity: number;
      referenceNo: string;
      notes: string;
      date?: string;
    }
  ) => {
    let targetAssignment: MediaPartyAssignment | undefined;
    const p = parties.find((item) => item.id === parentPartyId);
    const s = p?.sites.find((item) => item.id === siteId);
    const m = s?.mediaUnits.find((item) => item.id === mediaId);
    targetAssignment = m?.multiParties.find(
      (a) => a.id === assignedPartyId || a.partyId === assignedPartyId
    );
    if (!targetAssignment) return;

    let newStock = targetAssignment.currentStock;
    if (movement.type === 'Inward') {
      newStock += movement.quantity;
    } else if (movement.type === 'Outward') {
      newStock -= movement.quantity;
    } else if (movement.type === 'Adjustment') {
      newStock = movement.quantity;
    }

    const newTxn: StockTransaction = {
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: movement.date || new Date().toISOString().split('T')[0],
      type: movement.type,
      quantity: movement.quantity,
      referenceNo: movement.referenceNo,
      notes: movement.notes,
      balanceAfter: newStock,
    };

    if (isSupabaseMode) {
      try {
        await insertStockMovementToDb(targetAssignment.id, newStock, newTxn);
      } catch (err) {
        handleError(err);
      }
    }

    setParties((prev) =>
      prev.map((partyItem) => {
        if (partyItem.id === parentPartyId) {
          return {
            ...partyItem,
            sites: partyItem.sites.map((siteItem) => {
              if (siteItem.id === siteId) {
                return {
                  ...siteItem,
                  mediaUnits: siteItem.mediaUnits.map((mediaItem) => {
                    if (mediaItem.id === mediaId) {
                      return {
                        ...mediaItem,
                        multiParties: mediaItem.multiParties.map((assignment) => {
                          if (assignment.id === targetAssignment?.id) {
                            return {
                              ...assignment,
                              currentStock: newStock,
                              stockTransactions: [newTxn, ...assignment.stockTransactions],
                            };
                          }
                          return assignment;
                        }),
                      };
                    }
                    return mediaItem;
                  }),
                };
              }
              return siteItem;
            }),
          };
        }
        return partyItem;
      })
    );
  };

  const recordBillingTransaction = async (
    parentPartyId: string,
    siteId: string,
    mediaId: string,
    assignedPartyId: string,
    txn: {
      type: BillingTransaction['type'];
      amount: number;
      referenceNo: string;
      description: string;
      date?: string;
    }
  ) => {
    const p = parties.find((item) => item.id === parentPartyId);
    const s = p?.sites.find((item) => item.id === siteId);
    const m = s?.mediaUnits.find((item) => item.id === mediaId);
    const targetAssignment = m?.multiParties.find(
      (a) => a.id === assignedPartyId || a.partyId === assignedPartyId
    );
    if (!targetAssignment) return;

    let newBilled = targetAssignment.totalBilled;
    let newPaid = targetAssignment.totalPaid;
    if (txn.type === 'Invoice' || txn.type === 'Debit') {
      newBilled += txn.amount;
    } else if (txn.type === 'Payment' || txn.type === 'Credit') {
      newPaid += txn.amount;
    }
    const newOutstanding = newBilled - newPaid;

    const newTxn: BillingTransaction = {
      id: `bil-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: txn.date || new Date().toISOString().split('T')[0],
      type: txn.type,
      amount: txn.amount,
      referenceNo: txn.referenceNo,
      description: txn.description,
      balanceAfter: newOutstanding,
    };

    if (isSupabaseMode) {
      try {
        await insertBillingTransactionToDb(
          targetAssignment.id,
          { totalBilled: newBilled, totalPaid: newPaid, outstandingBalance: newOutstanding },
          newTxn
        );
      } catch (err) {
        handleError(err);
      }
    }

    setParties((prev) =>
      prev.map((partyItem) => {
        if (partyItem.id === parentPartyId) {
          return {
            ...partyItem,
            sites: partyItem.sites.map((siteItem) => {
              if (siteItem.id === siteId) {
                return {
                  ...siteItem,
                  mediaUnits: siteItem.mediaUnits.map((mediaItem) => {
                    if (mediaItem.id === mediaId) {
                      return {
                        ...mediaItem,
                        multiParties: mediaItem.multiParties.map((assignment) => {
                          if (assignment.id === targetAssignment.id) {
                            return {
                              ...assignment,
                              totalBilled: newBilled,
                              totalPaid: newPaid,
                              outstandingBalance: newOutstanding,
                              billingTransactions: [newTxn, ...assignment.billingTransactions],
                            };
                          }
                          return assignment;
                        }),
                      };
                    }
                    return mediaItem;
                  }),
                };
              }
              return siteItem;
            }),
          };
        }
        return partyItem;
      })
    );
  };

  const exportDataJSON = () => {
    const data = {
      app: 'PZE ERP',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      company,
      ptConfig,
      employees,
      attendance,
      invoices,
      parties,
    };
    return JSON.stringify(data, null, 2);
  };

  const importDataJSON = async (jsonStr: string): Promise<boolean> => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (isSupabaseMode) {
        await restoreBackupToSupabase(parsed);
        await refreshFromDatabase();
        return true;
      }
      if (parsed.company) setCompany(parsed.company);
      if (parsed.ptConfig) setPtConfig(parsed.ptConfig);
      if (parsed.employees) setEmployees(parsed.employees);
      if (parsed.attendance) setAttendance(parsed.attendance);
      if (parsed.invoices) setInvoices(parsed.invoices);
      if (parsed.parties) setParties(parsed.parties);
      return true;
    } catch (err) {
      console.error('Failed to import JSON backup', err);
      setDbError(err instanceof Error ? err.message : 'Failed to restore JSON backup.');
      return false;
    }
  };

  return (
    <BizContext.Provider
      value={{
        isSupabaseMode,
        isLoading,
        dbError,
        clearDbError,
        refreshFromDatabase,
        userEmail,
        signOut: onSignOut,
        company,
        updateCompany,
        ptConfig,
        updatePTConfig,
        resetPTConfig,
        employees,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        attendance,
        markAttendance,
        bulkMarkAttendance,
        selectedMonth,
        setSelectedMonth,
        selectedYear,
        setSelectedYear,
        generateMonthlySalarySlips,
        salarySlips,
        updateSalarySlipStatus,
        invoices,
        createInvoice,
        updateInvoice,
        deleteInvoice,
        parties,
        addParty,
        updateParty,
        deleteParty,
        addSiteToParty,
        updateSite,
        deleteSite,
        addMediaToSite,
        updateMedia,
        deleteMedia,
        assignPartyToMedia,
        recordStockMovement,
        recordBillingTransaction,
        exportDataJSON,
        importDataJSON,
      }}
    >
      {children}
    </BizContext.Provider>
  );
};

export const useBiz = () => {
  const ctx = useContext(BizContext);
  if (!ctx) throw new Error('useBiz must be used within a BizProvider');
  return ctx;
};
