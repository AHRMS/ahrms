const prisma = require("../utils/prisma");
const { documentChecklist } = require("../utils/documentChecklist");

const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
const daysBetween = (a, b) => Math.floor((new Date(b) - new Date(a)) / 86400000);

const MANDATORY = documentChecklist.filter((d) => d.mandatory);

// licences in the registrations JSON that carry an expiry worth tracking
const EXPIRING_REGS = [
  { key: "shops", label: "Shops & Establishment" },
  { key: "factory", label: "Factory Licence" },
  { key: "clra", label: "Labour Licence (CLRA)" },
];

const emptyAttendance = () => ({
  today: { present: 0, absent: 0 },
  month: { present: 0, absent: 0, halfDay: 0, onLeave: 0 },
});

const emptyPay = () => ({ basic: 0, allowances: 0, deductions: 0, net: 0 });

exports.overview = async (req, res, next) => {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const soon = new Date(now.getTime() + 60 * 86400000); // 60-day horizon

    // local calendar date, same rule the attendance page uses
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));

    const [
      companies, activeEmployees, joiners, exits, runs, held, attRows, slips,
    ] = await Promise.all([
      prisma.company.findMany({ include: { documents: true }, orderBy: { name: "asc" } }),
      prisma.employee.findMany({
        where: { status: "Active", joiningStatus: "joined" },
        select: { id: true, companyId: true, fullName: true, employeeCode: true, ctcMonthly: true },
      }),
      prisma.employee.findMany({
        where: { joiningStatus: "in_progress" },
        include: { company: { select: { name: true } } },
        orderBy: { startedOn: "asc" },
      }),
      prisma.exit.findMany({
        where: { status: "in_progress" },
        include: {
          employee: { select: { fullName: true, employeeCode: true } },
          company: { select: { name: true } },
        },
        orderBy: { lastWorkingDay: "asc" },
      }),
      prisma.payrollRun.findMany({ where: { year, month } }),
      prisma.employee.findMany({
        where: { status: "Active", joiningStatus: "joined", salaryHold: true },
        include: { company: { select: { name: true } } },
        orderBy: { fullName: "asc" },
      }),
      // attendance marks this month for people on the active roster
      prisma.attendanceDay.findMany({
        where: {
          date: { gte: monthStart, lte: monthEnd },
          employee: { status: "Active", joiningStatus: "joined" },
        },
        select: { employeeId: true, companyId: true, date: true, status: true },
      }),
      // payslips of this month's payroll runs, for the payroll overview
      prisma.payslip.findMany({
        where: { run: { year, month } },
        select: {
          earnings: true,
          grossEarned: true,
          totalDeductions: true,
          netPay: true,
          run: { select: { companyId: true } },
        },
      }),
    ]);

    // --- per-company aggregates ---
    const headByCompany = new Map();
    const ctcByCompany = new Map();
    activeEmployees.forEach((e) => {
      headByCompany.set(e.companyId, (headByCompany.get(e.companyId) || 0) + 1);
      ctcByCompany.set(e.companyId, (ctcByCompany.get(e.companyId) || 0) + (e.ctcMonthly || 0));
    });
    const runByCompany = new Map(runs.map((r) => [r.companyId, r]));

    const attByCompany = new Map();
    const attSlot = (id) => {
      if (!attByCompany.has(id)) attByCompany.set(id, emptyAttendance());
      return attByCompany.get(id);
    };
    attRows.forEach((r) => {
      const s = attSlot(r.companyId);
      const isToday = iso(r.date) === todayKey;
      if (r.status === "P") {
        s.month.present += 1;
        if (isToday) s.today.present += 1;
      } else if (r.status === "A") {
        s.month.absent += 1;
        if (isToday) s.today.absent += 1;
      } else if (r.status === "HD") {
        s.month.halfDay += 1;
      } else if (r.status === "PL") {
        s.month.onLeave += 1;
      }
    });

    // today's status for every active employee, so the dashboard can list them all
    const todayStatus = new Map();
    attRows.forEach((r) => {
      if (iso(r.date) === todayKey) todayStatus.set(r.employeeId, r.status);
    });
    const companyNameById = new Map(companies.map((c) => [c.id, c.name]));
    const todayAttendance = activeEmployees
      .map((e) => ({
        id: e.id,
        name: e.fullName,
        code: e.employeeCode,
        company: companyNameById.get(e.companyId) || "",
        status: todayStatus.get(e.id) || "",
      }))
      .sort((a, b) => a.company.localeCompare(b.company) || a.name.localeCompare(b.name));

    const payByCompany = new Map();
    slips.forEach((p) => {
      const id = p.run.companyId;
      const e = p.earnings || {};
      const gross = Number(p.grossEarned) || 0;
      const basic = Number(e.basic) || 0;
      const pay = payByCompany.get(id) || emptyPay();
      pay.basic += basic;
      pay.allowances += Math.max(gross - basic, 0);
      pay.deductions += Number(p.totalDeductions) || 0;
      pay.net += Number(p.netPay) || 0;
      payByCompany.set(id, pay);
    });

    const expiringLicences = [];
    let companiesWithMissingDocs = 0;

    const companyRows = companies.map((c) => {
      const received = new Set(
        c.documents.filter((d) => d.status === "received").map((d) => d.docKey)
      );
      const missing = MANDATORY.filter((d) => !received.has(d.key));
      if (missing.length) companiesWithMissingDocs += 1;

      // expiring / expired licences
      const regs = c.registrations || {};
      EXPIRING_REGS.forEach((r) => {
        const till = regs?.[r.key]?.validTill;
        if (till) {
          const d = new Date(till);
          if (d <= soon) {
            expiringLicences.push({
              companyId: c.id,
              company: c.name,
              licence: r.label,
              validTill: iso(till),
              expired: d < now,
              daysLeft: daysBetween(now, till),
            });
          }
        }
      });

      const run = runByCompany.get(c.id);
      const pay = payByCompany.get(c.id) || emptyPay();
      return {
        id: c.id,
        name: c.name,
        code: c.code,
        status: c.status,
        headcount: headByCompany.get(c.id) || 0,
        payrollCost: ctcByCompany.get(c.id) || 0,
        missingDocs: missing.length,
        payrollStatus: run?.status || "none",
        payrollNet: run?.totalNet || 0,
        // attendance and payroll figures for the dashboard charts
        attendance: attByCompany.get(c.id) || emptyAttendance(),
        payroll: {
          basic: Math.round(pay.basic),
          allowances: Math.round(pay.allowances),
          deductions: Math.round(pay.deductions),
          net: Math.round(pay.net),
        },
      };
    });

    expiringLicences.sort((a, b) => a.daysLeft - b.daysLeft);

    // --- practice totals ---
    const totalEmployees = activeEmployees.length;
    const totalPayrollCost = activeEmployees.reduce((s, e) => s + (e.ctcMonthly || 0), 0);
    const activeCompanies = companies.filter((c) => c.status === "Active").length;

    const payrollDone = companyRows.filter(
      (c) => c.payrollStatus === "finalised" || c.payrollStatus === "paid"
    ).length;
    const payrollPending = companyRows.filter(
      (c) => c.headcount > 0 && (c.payrollStatus === "none" || c.payrollStatus === "draft")
    );

    // --- attention lists ---
    const joinersList = joiners.map((j) => ({
      id: j.id,
      name: j.fullName,
      code: j.employeeCode,
      company: j.company?.name,
      stage: j.joiningStage,
      daysOpen: daysBetween(j.startedOn, now),
    }));

    const exitsList = exits.map((x) => ({
      id: x.id,
      name: x.employee?.fullName,
      code: x.employee?.employeeCode,
      company: x.company?.name,
      lastWorkingDay: iso(x.lastWorkingDay),
      daysLeft: x.lastWorkingDay ? daysBetween(now, x.lastWorkingDay) : null,
    }));

    res.json({
      asOf: iso(now),
      period: { year, month },
      totals: {
        companies: companies.length,
        activeCompanies,
        employees: totalEmployees,
        payrollCost: Math.round(totalPayrollCost),
        payrollDone,
        payrollTotal: companyRows.filter((c) => c.headcount > 0).length,
      },
      companies: companyRows,
      todayAttendance,
      attention: {
        payrollPending,
        joiners: joinersList,
        exits: exitsList,
        expiringLicences,
        companiesWithMissingDocs,
        docAlerts: companyRows.filter((c) => c.missingDocs > 0),
        salaryHold: held.map((h) => ({
          id: h.id,
          name: h.fullName,
          code: h.employeeCode,
          company: h.company?.name,
          reason: h.salaryHoldReason || "",
        })),
      },
    });
  } catch (e) {
    next(e);
  }
};