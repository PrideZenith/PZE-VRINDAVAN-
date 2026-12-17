import React, { useState } from 'react';
import { useBiz } from '../context/BizContext';
import { formatINR, getMonthName, getDaysInMonth } from '../utils/calculations';
import { Employee, SalarySlip, AttendanceRecord } from '../types';
import { SalarySlipModal } from './SalarySlipModal';
import {
  Calendar,
  Users,
  Check,
  Clock,
  Plus,
  AlertCircle,
  FileSpreadsheet,
  Download,
  Eye,
  Info,
  DollarSign,
  TrendingDown,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';

export const AttendancePayrollView: React.FC = () => {
  const {
    employees,
    attendance,
    markAttendance,
    bulkMarkAttendance,
    selectedMonth,
    setSelectedMonth,
    selectedYear,
    setSelectedYear,
    salarySlips,
    updateSalarySlipStatus,
    addEmployee,
    ptConfig,
  } = useBiz();

  const [activeSubTab, setActiveSubTab] = useState<'salary' | 'attendance' | 'employees'>('salary');
  const [selectedSlip, setSelectedSlip] = useState<SalarySlip | null>(null);
  const [attendanceDate, setAttendanceDate] = useState<string>(
    `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-15`
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);

  // New Employee Form State
  const [newEmp, setNewEmp] = useState({
    name: '',
    code: `EMP-${(employees.length + 1).toString().padStart(2, '0')}`,
    designation: '',
    department: 'Field Operations',
    baseSalary: 12000,
    allowances: 1000,
    joiningDate: new Date().toISOString().split('T')[0],
    phone: '',
    email: '',
    pan: '',
    bankAccount: '',
    ifsc: '',
    status: 'active' as const,
  });

  const isFeb = selectedMonth === 2;
  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);

  // Summary Metrics
  const totalGross = salarySlips.reduce((acc, s) => acc + s.grossSalary, 0);
  const totalPT = salarySlips.reduce((acc, s) => acc + s.ptDeduction, 0);
  const totalNet = salarySlips.reduce((acc, s) => acc + s.netSalary, 0);

  const filteredSlips = salarySlips.filter(
    (s) =>
      s.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmp.name) return;
    await addEmployee(newEmp);
    setShowAddEmpModal(false);
    setNewEmp({
      name: '',
      code: `EMP-${(employees.length + 2).toString().padStart(2, '0')}`,
      designation: '',
      department: 'Field Operations',
      baseSalary: 12000,
      allowances: 1000,
      joiningDate: new Date().toISOString().split('T')[0],
      phone: '',
      email: '',
      pan: '',
      bankAccount: '',
      ifsc: '',
      status: 'active',
    });
  };

  const handleQuickMonthSwitch = (m: number) => {
    setSelectedMonth(m);
    setAttendanceDate(`${selectedYear}-${m.toString().padStart(2, '0')}-15`);
  };

  const handleMarkAllPresentForDate = async () => {
    const list = employees.map((emp) => ({
      employeeId: emp.id,
      status: 'P' as const,
    }));
    await bulkMarkAttendance(attendanceDate, list);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Professional Tax Statutory Rule Compliance */}
      <div className={`p-4 rounded-xl border transition-colors ${
        isFeb
          ? 'bg-amber-50/70 border-amber-200 text-amber-950'
          : 'bg-blue-50/70 border-blue-200 text-blue-950'
      }`}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-lg shrink-0 ${isFeb ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">
                  Statutory Professional Tax (PT) Active Rule
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  isFeb ? 'bg-amber-200 text-amber-900' : 'bg-blue-200 text-blue-900'
                }`}>
                  {isFeb ? 'FEBRUARY SPECIAL SLAB' : 'REGULAR MONTHS SLAB'}
                </span>
              </div>
              <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
                {isFeb ? (
                  <span>
                    <strong>For February ({getMonthName(selectedMonth)} {selectedYear}):</strong> Salary &gt; ₹10,000 = <strong className="text-amber-900 font-mono">₹300 PT</strong> | Salary &gt; ₹7,500 to ₹10,000 = <strong className="text-amber-900 font-mono">₹175 PT</strong> | Salary ≤ ₹7,500 = <strong className="text-neutral-700 font-mono">₹0 (Exempt)</strong>
                  </span>
                ) : (
                  <span>
                    <strong>For Regular Months ({getMonthName(selectedMonth)} {selectedYear}):</strong> Salary &gt; ₹10,000 = <strong className="text-blue-900 font-mono">₹200 PT</strong> | Salary &gt; ₹7,500 to ₹10,000 = <strong className="text-blue-900 font-mono">₹175 PT</strong> | Salary ≤ ₹7,500 = <strong className="text-neutral-700 font-mono">₹0 (Exempt)</strong>
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Quick Month Switch buttons to immediately verify PT calculation */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-neutral-500 font-medium hidden sm:inline">Quick Compare:</span>
            <button
              onClick={() => handleQuickMonthSwitch(2)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-all cursor-pointer ${
                isFeb
                  ? 'bg-amber-800 text-white border-amber-900 shadow-xs'
                  : 'bg-white text-neutral-800 border-neutral-300 hover:bg-neutral-100'
              }`}
            >
              Feb Month (PT ₹300)
            </button>
            <button
              onClick={() => handleQuickMonthSwitch(3)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-all cursor-pointer ${
                !isFeb && selectedMonth === 3
                  ? 'bg-blue-800 text-white border-blue-900 shadow-xs'
                  : 'bg-white text-neutral-800 border-neutral-300 hover:bg-neutral-100'
              }`}
            >
              March Month (PT ₹200)
            </button>
          </div>
        </div>
      </div>

      {/* Control Bar: Subtabs + Month/Year Selector */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-3.5 rounded-xl border border-neutral-200">
        {/* Subtabs */}
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
          <button
            onClick={() => setActiveSubTab('salary')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeSubTab === 'salary'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Salary Sheet & PT ({salarySlips.length})
          </button>
          <button
            onClick={() => setActiveSubTab('attendance')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeSubTab === 'attendance'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Daily Attendance Register
          </button>
          <button
            onClick={() => setActiveSubTab('employees')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeSubTab === 'employees'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Employee Roster ({employees.length})
          </button>
        </div>

        {/* Month & Year Selectors */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-lg px-2.5 py-1">
            <Calendar className="w-3.5 h-3.5 text-neutral-500" />
            <select
              value={selectedMonth}
              onChange={(e) => handleQuickMonthSwitch(Number(e.target.value))}
              className="text-xs font-semibold text-neutral-800 bg-transparent border-none focus:outline-hidden cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                <option key={m} value={m}>
                  {getMonthName(m)} {m === 2 ? '(Feb PT Rule)' : ''}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="text-xs font-semibold text-neutral-800 bg-transparent border-none focus:outline-hidden cursor-pointer"
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowAddEmpModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: SALARY SHEET & STATUTORY PT VIEW */}
      {activeSubTab === 'salary' && (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs">
              <div className="text-xs text-neutral-500 font-medium">Payroll Period</div>
              <div className="text-lg font-bold text-neutral-900 mt-1">
                {getMonthName(selectedMonth)} {selectedYear}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                {daysInMonth} Days in Month
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs">
              <div className="text-xs text-neutral-500 font-medium">Total Earned Gross</div>
              <div className="text-lg font-bold text-neutral-900 mt-1 font-mono tabular-nums">
                {formatINR(totalGross)}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Across {salarySlips.length} Staff
              </div>
            </div>

            <div className={`p-4 rounded-xl border shadow-2xs ${
              isFeb ? 'bg-amber-50/50 border-amber-300' : 'bg-blue-50/50 border-blue-200'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-700">Total PT Deducted</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  isFeb ? 'bg-amber-200 text-amber-900' : 'bg-blue-200 text-blue-900'
                }`}>
                  {isFeb ? 'Feb ₹300/₹175' : 'Reg ₹200/₹175'}
                </span>
              </div>
              <div className="text-lg font-bold text-neutral-900 mt-1 font-mono tabular-nums">
                {formatINR(totalPT)}
              </div>
              <div className="text-[11px] text-neutral-600 mt-0.5">
                Statutory Professional Tax
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs">
              <div className="text-xs text-neutral-500 font-medium">Net Disbursable Salary</div>
              <div className="text-lg font-bold text-emerald-700 mt-1 font-mono tabular-nums">
                {formatINR(totalNet)}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Net bank credit balance
              </div>
            </div>
          </div>

          {/* Salary Table */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-50/40">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-neutral-900">
                  Attendance-Based Salary & PT Deduction Register
                </span>
                <span className="text-xs text-neutral-500">
                  · {getMonthName(selectedMonth)} {selectedYear}
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="Filter employee or department..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-64 px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-neutral-900"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-neutral-100 text-neutral-700 font-semibold border-b border-neutral-200">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3 text-right">Base Salary</th>
                    <th className="py-3 px-3 text-center">Month Days</th>
                    <th className="py-3 px-3 text-center">Payable Days</th>
                    <th className="py-3 px-3 text-right">Earned Gross</th>
                    <th className="py-3 px-3 text-right bg-amber-50/70 border-x border-amber-200 text-amber-950">
                      PT Cut ({isFeb ? 'Feb Rule' : 'Regular'})
                    </th>
                    <th className="py-3 px-3 text-right font-bold text-neutral-900">Net Salary</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filteredSlips.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-neutral-500 text-xs">
                        {employees.length === 0
                          ? 'No employees added yet. Click "Add New Employee" above to calculate attendance-based salary & PT.'
                          : 'No matching employees found for your filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredSlips.map((slip) => {
                      const isAbove10K = slip.grossSalary > 10000;
                      const isBetween7500And10K = slip.grossSalary > 7500 && slip.grossSalary <= 10000;

                      return (
                        <tr key={slip.id} className="hover:bg-neutral-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-neutral-900">{slip.employeeName}</div>
                            <div className="text-[11px] text-neutral-500 flex items-center gap-1.5">
                              <span className="font-mono">{slip.employeeCode}</span>
                              <span>·</span>
                              <span>{slip.designation}</span>
                            </div>
                          </td>

                          <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-600">
                            {formatINR(slip.baseSalary)}
                          </td>

                          <td className="py-3 px-3 text-center font-mono tabular-nums text-neutral-500">
                            {slip.totalDaysInMonth}
                          </td>

                          <td className="py-3 px-3 text-center font-mono tabular-nums">
                            <span className="inline-block px-2 py-0.5 bg-neutral-100 text-neutral-800 rounded font-bold">
                              {slip.payableDays}
                            </span>
                          </td>

                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-neutral-900">
                            {formatINR(slip.grossSalary)}
                          </td>

                          {/* Professional Tax Column with clear rule breakdown badge */}
                          <td className="py-3 px-3 text-right bg-amber-50/40 border-x border-amber-200">
                            <div className="font-mono tabular-nums font-bold text-amber-900 text-sm">
                              {formatINR(slip.ptDeduction)}
                            </div>
                            <div className="text-[10px] text-amber-800">
                              {isAbove10K ? (
                                <span>&gt;10K ({isFeb ? 'Feb: ₹300' : 'Reg: ₹200'})</span>
                              ) : isBetween7500And10K ? (
                                <span>&gt;7.5K-10K (₹175)</span>
                              ) : (
                                <span className="text-neutral-500">≤7.5K (Exempt ₹0)</span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-700 text-sm">
                            {formatINR(slip.netSalary)}
                          </td>

                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() =>
                                updateSalarySlipStatus(
                                  slip.id,
                                  slip.status === 'Paid' ? 'Draft' : 'Paid',
                                  new Date().toISOString().split('T')[0],
                                  'Bank Transfer NEFT'
                                )
                              }
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                                slip.status === 'Paid'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                              }`}
                            >
                              {slip.status}
                            </button>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setSelectedSlip(slip)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-neutral-800 bg-white border border-neutral-300 rounded hover:bg-neutral-100 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-neutral-500" />
                              <span>Payslip</span>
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

      {/* SUBTAB 2: DAILY ATTENDANCE REGISTER */}
      {activeSubTab === 'attendance' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                Select Date:
              </label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-hidden"
              />
              <span className="text-xs text-neutral-500 hidden sm:inline">
                ({new Date(attendanceDate).toLocaleDateString('en-IN', { weekday: 'long' })})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleMarkAllPresentForDate}
                className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                Mark All Present for Today
              </button>
            </div>
          </div>

          {/* Attendance Marking Table */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-neutral-200 bg-neutral-50/50 flex justify-between items-center">
              <div>
                <span className="text-sm font-bold text-neutral-900">Daily Attendance Marking</span>
                <p className="text-xs text-neutral-500">
                  Click on status button to update attendance for {attendanceDate}.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-600">
                <span className="flex items-center gap-1 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> P = Present (1.0)</span>
                <span className="flex items-center gap-1 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> HD = Half Day (0.5)</span>
                <span className="flex items-center gap-1 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> A = Absent (0.0)</span>
                <span className="flex items-center gap-1 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> PL = Paid Leave</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-neutral-100 text-neutral-700 font-semibold border-b border-neutral-200">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-4 text-center">Status for {attendanceDate}</th>
                    <th className="py-3 px-3 text-center">Overtime Hours</th>
                    <th className="py-3 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {employees.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-neutral-500 text-xs">
                        No employees in roster yet. Add staff members to begin marking daily attendance.
                      </td>
                    </tr>
                  ) : (
                    employees.map((emp) => {
                      const record = attendance.find(
                        (r) => r.employeeId === emp.id && r.date === attendanceDate
                      );
                      const currentStatus = record?.status || 'P';
                      const currentOT = record?.overtimeHours || 0;

                      return (
                        <tr key={emp.id} className="hover:bg-neutral-50/50">
                          <td className="py-3 px-4">
                            <div className="font-bold text-neutral-900">{emp.name}</div>
                            <div className="text-[11px] text-neutral-500 font-mono">{emp.code}</div>
                          </td>

                          <td className="py-3 px-3 text-neutral-600">
                            {emp.department} · {emp.designation}
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => markAttendance(emp.id, attendanceDate, 'P')}
                                className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                                  currentStatus === 'P'
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                                }`}
                              >
                                P (1.0)
                              </button>

                              <button
                                onClick={() => markAttendance(emp.id, attendanceDate, 'HD')}
                                className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                                  currentStatus === 'HD'
                                    ? 'bg-amber-600 text-white shadow-xs'
                                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                                }`}
                              >
                                HD (0.5)
                              </button>

                              <button
                                onClick={() => markAttendance(emp.id, attendanceDate, 'A')}
                                className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                                  currentStatus === 'A'
                                    ? 'bg-rose-600 text-white shadow-xs'
                                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                                }`}
                              >
                                A (0.0)
                              </button>

                              <button
                                onClick={() => markAttendance(emp.id, attendanceDate, 'PL')}
                                className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                                  currentStatus === 'PL'
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                                }`}
                              >
                                PL (Leave)
                              </button>

                              <button
                                onClick={() => markAttendance(emp.id, attendanceDate, 'WO')}
                                className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                                  currentStatus === 'WO'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                                }`}
                              >
                                WO
                              </button>
                            </div>
                          </td>

                          <td className="py-3 px-3 text-center">
                            <input
                              type="number"
                              min="0"
                              max="8"
                              value={currentOT}
                              onChange={(e) =>
                                markAttendance(
                                  emp.id,
                                  attendanceDate,
                                  currentStatus,
                                  Number(e.target.value)
                                )
                              }
                              className="w-16 px-2 py-1 text-center font-mono text-xs border border-neutral-300 rounded focus:outline-hidden"
                            />
                          </td>

                          <td className="py-3 px-4">
                            <input
                              type="text"
                              placeholder="Optional shift notes..."
                              value={record?.notes || ''}
                              onChange={(e) =>
                                markAttendance(
                                  emp.id,
                                  attendanceDate,
                                  currentStatus,
                                  currentOT,
                                  e.target.value
                                )
                              }
                              className="w-full px-2 py-1 text-xs border border-neutral-300 rounded focus:outline-hidden"
                            />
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

      {/* SUBTAB 3: EMPLOYEE ROSTER */}
      {activeSubTab === 'employees' && (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-neutral-200 flex justify-between items-center bg-neutral-50/50">
            <div>
              <span className="text-sm font-bold text-neutral-900">Employee Master Roster</span>
              <p className="text-xs text-neutral-500">
                Staff members, base salary structures, and statutory PAN & Bank details.
              </p>
            </div>
            <button
              onClick={() => setShowAddEmpModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Staff</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-neutral-100 text-neutral-700 font-semibold border-b border-neutral-200">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-3">Designation</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3 text-right">Base Salary</th>
                  <th className="py-3 px-3 text-right">Allowances</th>
                  <th className="py-3 px-3 font-mono">PAN</th>
                  <th className="py-3 px-3 font-mono">Bank Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-neutral-500 text-xs">
                      No staff members added yet. Click "Add Staff" above to register employees.
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-neutral-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-neutral-900">{emp.code}</td>
                      <td className="py-3 px-4 font-bold text-neutral-900">{emp.name}</td>
                      <td className="py-3 px-3 text-neutral-600">{emp.designation}</td>
                      <td className="py-3 px-3 text-neutral-600">{emp.department}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-neutral-900">
                        {formatINR(emp.baseSalary)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-600">
                        {formatINR(emp.allowances)}
                      </td>
                      <td className="py-3 px-3 font-mono text-neutral-600">{emp.pan || '-'}</td>
                      <td className="py-3 px-3 font-mono text-neutral-600">
                        {emp.bankAccount ? `${emp.bankAccount}${emp.ifsc ? ` (${emp.ifsc})` : ''}` : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payslip Letterhead Modal */}
      {selectedSlip && (
        <SalarySlipModal
          slip={selectedSlip}
          onClose={() => setSelectedSlip(null)}
        />
      )}

      {/* Add Employee Modal */}
      {showAddEmpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-neutral-200 max-w-lg w-full p-6">
            <h3 className="text-base font-bold text-neutral-900 mb-4">Add New Employee</h3>
            <form onSubmit={handleCreateEmployee} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Employee Code</label>
                  <input
                    type="text"
                    required
                    value={newEmp.code}
                    onChange={(e) => setNewEmp({ ...newEmp, code: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newEmp.name}
                    onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Designation</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Site Supervisor"
                    value={newEmp.designation}
                    onChange={(e) => setNewEmp({ ...newEmp, designation: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Department</label>
                  <select
                    value={newEmp.department}
                    onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md"
                  >
                    <option value="Field Operations">Field Operations</option>
                    <option value="Site Engineering">Site Engineering</option>
                    <option value="Media Studio">Media Studio</option>
                    <option value="Technical">Technical</option>
                    <option value="Administration">Administration</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Base Monthly Salary (₹)</label>
                  <input
                    type="number"
                    required
                    value={newEmp.baseSalary}
                    onChange={(e) => setNewEmp({ ...newEmp, baseSalary: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Allowances (₹)</label>
                  <input
                    type="number"
                    value={newEmp.allowances}
                    onChange={(e) => setNewEmp({ ...newEmp, allowances: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">PAN Number</label>
                  <input
                    type="text"
                    placeholder="ABCDE1234F"
                    value={newEmp.pan}
                    onChange={(e) => setNewEmp({ ...newEmp, pan: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-semibold mb-1">Bank Account No.</label>
                  <input
                    type="text"
                    value={newEmp.bankAccount}
                    onChange={(e) => setNewEmp({ ...newEmp, bankAccount: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAddEmpModal(false)}
                  className="px-4 py-2 border border-neutral-300 rounded-md font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white rounded-md font-semibold hover:bg-neutral-800"
                >
                  Save Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
