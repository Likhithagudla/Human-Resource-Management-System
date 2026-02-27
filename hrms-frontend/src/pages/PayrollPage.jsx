import React, { useState, useEffect } from 'react'
import { getEmployeePayroll, getDepartmentPayroll, getAllPayrolls, getAllEmployees, getAllDepartments } from '../services/api'
import Toast from '../components/Toast'
import Loader from '../components/Loader'
import { normalizeDate, displayDate } from '../utils/dateUtils'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

// Current month is the maximum selectable period — no future payslips
const NOW = new Date()
const CURRENT_MONTH = NOW.getMonth() + 1  // 1-indexed
const CURRENT_YEAR  = NOW.getFullYear()

// Build list of years: from 2020 to current year only
const YEAR_OPTIONS = []
for (let y = 2020; y <= CURRENT_YEAR; y++) YEAR_OPTIONS.push(y)

function generatePayslipHTML(emp, month, year) {
  const fmt = n => n != null ? `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits:2 })}` : '—'
  const monthName = MONTHS[month - 1]
  const totalDed = ((emp.pfDeduction || 0) + (emp.leaveDeduction || 0)).toFixed(2)
  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/><title>Payslip — ${emp.employeeName} — ${monthName} ${year}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Segoe UI',Arial,sans-serif;background:#fff;color:#1a1209;padding:40px;max-width:800px;margin:0 auto}
.header{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:20px;border-bottom:3px solid #B5622B;margin-bottom:24px}
.company{font-size:24px;font-weight:800;color:#B5622B;font-style:italic}.company-sub{font-size:12px;color:#7A6E60;margin-top:2px}
.payslip-title{text-align:right}.payslip-title h2{font-size:18px;font-weight:700}
.payslip-title p{font-size:12px;color:#7A6E60}.badge{display:inline-block;background:#EBF5F0;color:#2E7D5E;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700}
.emp-grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:24px}
.info-block label{font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#A89E92;font-weight:700}
.info-block p{font-size:14px;font-weight:600;color:#1A1209;margin-top:2px}
table{width:100%;border-collapse:collapse;margin-bottom:16px}
th{background:#F3EDE3;padding:10px 14px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#7A6E60;border-bottom:2px solid #E8DFD0}
td{padding:10px 14px;font-size:13px;border-bottom:1px solid #F3EDE3}
.val{text-align:right;font-weight:600;font-family:monospace}
.ded{color:#C53030}.total-row{background:#F3EDE3}.total-row td{font-weight:800;font-size:14px}
.net-row{background:#2D4A3E}.net-row td{color:white;font-weight:800;font-size:16px;padding:14px}
.footer{text-align:center;margin-top:32px;padding-top:16px;border-top:1px solid #E8DFD0;font-size:11px;color:#A89E92}
@media print{body{padding:20px}}
</style></head>
<body>
<div class="header">
  <div><div class="company">Aurora HRMS</div><div class="company-sub">Human Resource Management System</div></div>
  <div class="payslip-title"><h2>PAY SLIP</h2><p>${monthName} ${year}</p><div class="badge">OFFICIAL</div></div>
</div>
<div class="emp-grid">
  <div>
    <div class="info-block" style="margin-bottom:14px"><label>Employee Name</label><p>${emp.employeeName||'—'}</p></div>
    <div class="info-block" style="margin-bottom:14px"><label>Employee ID</label><p>#${emp.employeeId}</p></div>
    <div class="info-block"><label>Designation</label><p>${emp.designation||'Employee'}</p></div>
  </div>
  <div>
    <div class="info-block" style="margin-bottom:14px"><label>Pay Period</label><p>${monthName} ${year}</p></div>
    <div class="info-block" style="margin-bottom:14px"><label>Date of Joining</label><p>${displayDate(emp.joiningDate)||'—'}</p></div>
    <div class="info-block"><label>Pay Date</label><p>${new Date().toLocaleDateString('en-IN')}</p></div>
  </div>
</div>
<table>
  <thead><tr><th>Earnings</th><th style="text-align:right">Amount</th></tr></thead>
  <tbody>
    <tr><td>Basic Salary</td><td class="val">${fmt(emp.basicSalary)}</td></tr>
    <tr><td>HRA (40% of Basic)</td><td class="val">${fmt(emp.hra)}</td></tr>
    <tr class="total-row"><td><strong>Gross Earnings</strong></td><td class="val"><strong>${fmt(emp.grossSalary)}</strong></td></tr>
  </tbody>
</table>
<table>
  <thead><tr><th>Deductions</th><th style="text-align:right">Amount</th></tr></thead>
  <tbody>
    <tr><td class="ded">Provident Fund (12% of Basic)</td><td class="val ded">- ${fmt(emp.pfDeduction)}</td></tr>
    ${(emp.leaveDays > 0) ? `<tr><td class="ded">Leave Deduction (${emp.leaveDays} working day${emp.leaveDays>1?'s':''} absent)</td><td class="val ded">- ${fmt(emp.leaveDeduction)}</td></tr>` : ''}
    <tr class="total-row"><td><strong>Total Deductions</strong></td><td class="val ded"><strong>- ₹${Number(totalDed).toLocaleString('en-IN', {minimumFractionDigits:2})}</strong></td></tr>
  </tbody>
</table>
<table>
  <tbody>
    <tr class="net-row"><td><strong>NET SALARY (Take Home)</strong></td><td class="val"><strong>${fmt(emp.netSalary)}</strong></td></tr>
  </tbody>
</table>
<div class="footer">
  Computer-generated payslip — no signature required &nbsp;·&nbsp; Generated on ${new Date().toLocaleString('en-IN')}<br/>
  © ${year} Aurora HR Solutions. All rights reserved.
</div>
</body></html>`
}

// Non-blocking download — uses setTimeout stagger so browser doesn't freeze
function downloadPayslip(emp, month, year) {
  const html = generatePayslipHTML(emp, month, year)
  const blob = new Blob([html], { type:'text/html' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `Payslip_EMP${emp.employeeId}_${MONTHS[month-1]}_${year}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  // Revoke after short delay so browser has time to start download
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function printPayslip(emp, month, year) {
  const html = generatePayslipHTML(emp, month, year)
  const win  = window.open('', '_blank', 'width=900,height=700')
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => { win.print(); }, 700)
}

export default function PayrollPage() {
  const [mode, setMode]           = useState('employee')
  const [empId, setEmpId]         = useState('')
  const [deptId, setDeptId]       = useState('')
  const [empData, setEmpData]     = useState(null)
  const [deptData, setDeptData]   = useState(null)
  const [allPayrolls, setAllPayrolls] = useState([])
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading]     = useState(false)
  const [bulkLoading, setBulkLoading] = useState(false)
  const [toast, setToast]         = useState(null)
  const [empError, setEmpError]   = useState(null)
  const [downloading, setDownloading] = useState(false)

  // Month/year selectors — capped at current month
  const [payslipMonth, setPayslipMonth] = useState(CURRENT_MONTH)
  const [payslipYear,  setPayslipYear]  = useState(CURRENT_YEAR)

  // Compute allowed months for selected year (if current year, cap at current month)
  const allowedMonths = MONTHS.map((m, i) => ({
    name: m, idx: i + 1,
    disabled: payslipYear === CURRENT_YEAR && i + 1 > CURRENT_MONTH
  }))

  // Load dropdowns
  useEffect(() => {
    Promise.all([
      getAllEmployees().catch(() => ({ data:[] })),
      getAllDepartments().catch(() => ({ data:[] }))
    ]).then(([er, dr]) => {
      setEmployees(er.data || [])
      setDepartments(dr.data || [])
    })
  }, [])

  // Auto-reload all payrolls when month/year changes in 'all' mode
  useEffect(() => {
    if (mode === 'all') loadAll()
  }, [mode, payslipMonth, payslipYear])

  // When year changes, clamp month to allowed range
  const handleYearChange = val => {
    const y = Number(val)
    setPayslipYear(y)
    if (y === CURRENT_YEAR && payslipMonth > CURRENT_MONTH) {
      setPayslipMonth(CURRENT_MONTH)
    }
    setEmpData(null); setDeptData(null)
  }

  const handleMonthChange = val => {
    setPayslipMonth(Number(val))
    setEmpData(null); setDeptData(null); setEmpError(null)
  }

  const loadAll = async () => {
    setBulkLoading(true)
    try {
      const r = await getAllPayrolls(payslipMonth, payslipYear)
      setAllPayrolls(r.data || [])
    } catch(e) {
      const msg = e?.response?.data?.error || 'Failed to load payrolls'
      setToast({ msg, type:'error' })
      setAllPayrolls([])
    } finally { setBulkLoading(false) }
  }

  const fetchEmp = async e => {
    e.preventDefault()
    setLoading(true); setEmpData(null); setEmpError(null)

    // Client-side pre-validation: check joining date BEFORE hitting API
    const selectedEmp = employees.find(emp => String(emp.employee_id) === String(empId))
    if (selectedEmp?.joiningDate) {
      const joiningStr = normalizeDate(selectedEmp.joiningDate)
      if (joiningStr) {
        const joiningYM = joiningStr.substring(0, 7)           // "yyyy-MM"
        const requestedYM = `${payslipYear}-${String(payslipMonth).padStart(2,'0')}`
        if (requestedYM < joiningYM) {
          setEmpError(
            `${selectedEmp.name} joined on ${joiningStr}. ` +
            `Payslips are only available from ${joiningStr.substring(0,7)} onward. ` +
            `You selected ${MONTHS[payslipMonth-1]} ${payslipYear}.`
          )
          setLoading(false)
          return
        }
      }
    }

    try {
      const r = await getEmployeePayroll(Number(empId), payslipMonth, payslipYear)
      setEmpData(r.data)
    } catch(err) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || err?.response?.data || 'Employee not found or invalid pay period'
      setEmpError(String(msg))
    } finally { setLoading(false) }
  }

  const fetchDept = async e => {
    e.preventDefault()
    setLoading(true); setDeptData(null)
    try {
      const r = await getDepartmentPayroll(Number(deptId))
      setDeptData(r.data)
    } catch(err) {
      const msg = err?.response?.data?.error || 'Department not found'
      setToast({ msg, type:'error' })
    } finally { setLoading(false) }
  }

  // Non-freezing bulk download — stagger 300ms per file
  const downloadAll = async (list) => {
    if (!list?.length || downloading) return
    setDownloading(true)
    setToast({ msg:`Preparing ${list.length} payslips for download…`, type:'success' })
    for (let i = 0; i < list.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 320))
      downloadPayslip(list[i], payslipMonth, payslipYear)
    }
    setDownloading(false)
    setToast({ msg:`${list.length} payslips downloaded!`, type:'success' })
  }

  const fmt = n => n != null ? `₹${Number(n).toLocaleString('en-IN')}` : '—'

  const PeriodSelector = () => (
    <div className="tile tile-sand mb-24 anim-up" style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 20px', flexWrap:'wrap' }}>
      <div style={{ fontFamily:'var(--font-display)', fontSize:13, fontWeight:700, color:'var(--ink-mute)', flexShrink:0 }}>Pay Period:</div>
      <select className="finput" value={payslipMonth} onChange={e => handleMonthChange(e.target.value)}
        style={{ marginBottom:0, maxWidth:160 }}>
        {allowedMonths.map(m => (
          <option key={m.idx} value={m.idx} disabled={m.disabled}>{m.name}{m.disabled ? ' (future)' : ''}</option>
        ))}
      </select>
      <select className="finput" value={payslipYear} onChange={e => handleYearChange(e.target.value)}
        style={{ marginBottom:0, maxWidth:100 }}>
        {YEAR_OPTIONS.map(y => <option key={y}>{y}</option>)}
      </select>
      <div style={{ fontSize:11, color:'var(--ink-dim)', fontStyle:'italic' }}>
        Payslips are available from an employee's joining month up to <strong>{MONTHS[CURRENT_MONTH-1]} {CURRENT_YEAR}</strong>
      </div>
    </div>
  )

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)}/>}

      <div className="ph anim-up">
        <div className="ph-left">
          <div className="ph-eyebrow">Finance</div>
          <div className="ph-title">Payroll & Payslips</div>
          <div className="ph-sub">
            Salary breakdowns with leave deductions · Generate & download payslips ·
            <strong style={{ color:'var(--amber)' }}> Future months are disabled</strong>
          </div>
        </div>
      </div>

      <div className="chips mb-24 anim-up">
        <div className={`chip ${mode==='employee'?'active':''}`} onClick={() => { setMode('employee'); setEmpData(null); setEmpError(null) }}>Individual</div>
        <div className={`chip ${mode==='department'?'active':''}`} onClick={() => { setMode('department'); setDeptData(null) }}>By Team</div>
        <div className={`chip ${mode==='all'?'active':''}`} onClick={() => setMode('all')}>All Payslips</div>
      </div>

      <PeriodSelector />

      {/* ── Individual ── */}
      {mode === 'employee' && (
        <div className="anim-up">
          <div className="tile tile-sand mb-24">
            <div style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700, marginBottom:14 }}>Employee Salary Breakdown</div>
            <form onSubmit={fetchEmp} style={{ display:'flex', gap:12, alignItems:'flex-end' }}>
              <div className="fg" style={{ flex:1, marginBottom:0 }}>
                <label className="flabel">Select Employee</label>
                <select className="finput" value={empId}
                  onChange={e => { setEmpId(e.target.value); setEmpData(null); setEmpError(null) }}>
                  <option value="">— Select an employee —</option>
                  {employees.filter(e => e.status === 'ACTIVE').map(e => (
                    <option key={e.employee_id} value={e.employee_id}>
                      #{e.employee_id} — {e.name}{e.joiningDate ? ` (joined ${normalizeDate(e.joiningDate)})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn btn-terra" type="submit" disabled={loading || !empId}>
                {loading ? 'Calculating…' : 'Calculate'}
              </button>
            </form>

            {empError && (
              <div style={{ marginTop:12, padding:'10px 14px', background:'#FFF5F5', border:'1px solid #FEB2B2', borderRadius:'var(--r-sm)', fontSize:13, color:'#C53030', lineHeight:1.5 }}>
                ⚠ {empError}
              </div>
            )}
          </div>

          {loading && <Loader text="Calculating salary…"/>}

          {empData && (
            <div className="tile anim-scale" style={{ padding:0, overflow:'hidden' }}>
              <div style={{ padding:'20px 24px', borderBottom:'1.5px solid var(--sand)', background:'var(--warm)', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
                <div>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:20, fontWeight:700 }}>{empData.employeeName} — #{empData.employeeId}</div>
                  <div className="fs-12 t-dim">{empData.designation} · Joined: {displayDate(empData.joiningDate)||'N/A'} · {MONTHS[payslipMonth-1]} {payslipYear}</div>
                </div>
                <div style={{ display:'flex', gap:8 }}>
                  <button className="btn" onClick={() => printPayslip(empData, payslipMonth, payslipYear)}>🖨 Print</button>
                  <button className="btn btn-forest" onClick={() => downloadPayslip(empData, payslipMonth, payslipYear)}>↓ Download</button>
                </div>
              </div>

              {[
                { label:'Basic Salary',         value: fmt(empData.basicSalary) },
                { label:'HRA (40% of basic)',    value: fmt(empData.hra) },
                { label:'Gross Earnings',        value: fmt(empData.grossSalary), bold:true },
                { label:'PF Deduction (12% of basic)', value: fmt(empData.pfDeduction), red:true },
                ...(empData.leaveDays > 0 ? [{
                  label:`Leave Deduction (${empData.leaveDays} working day${empData.leaveDays>1?'s':''} absent in ${MONTHS[payslipMonth-1]})`,
                  value: fmt(empData.leaveDeduction), red:true
                }] : []),
              ].map(r => (
                <div key={r.label} className="pay-row">
                  <div className="pay-label" style={{ fontWeight: r.bold ? 700 : undefined }}>
                    {r.red && <span style={{ fontSize:10, background:'#FFF5F5', color:'#C53030', padding:'2px 6px', borderRadius:4, marginRight:8, fontWeight:700 }}>–</span>}
                    {r.label}
                  </div>
                  <div className={`pay-value${r.red?' red':''}`} style={{ fontWeight: r.bold ? 700 : undefined }}>{r.value}</div>
                </div>
              ))}

              <div className="pay-total">
                <div className="pay-total-label">Net Salary (Take Home)</div>
                <div className="pay-total-value">{fmt(empData.netSalary)}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── By Department ── */}
      {mode === 'department' && (
        <div className="anim-up">
          <div className="tile tile-sand mb-24">
            <div style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700, marginBottom:14 }}>Department Payroll Report</div>
            <form onSubmit={fetchDept} style={{ display:'flex', gap:12, alignItems:'flex-end' }}>
              <div className="fg" style={{ flex:1, marginBottom:0 }}>
                <label className="flabel">Select Department</label>
                <select className="finput" value={deptId} onChange={e => { setDeptId(e.target.value); setDeptData(null) }}>
                  <option value="">— Select a department —</option>
                  {departments.map(d => (
                    <option key={d.department_id} value={d.department_id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <button className="btn btn-forest" type="submit" disabled={loading || !deptId}>
                {loading ? 'Generating…' : 'Generate'}
              </button>
            </form>
          </div>

          {loading && <Loader text="Generating report…"/>}

          {deptData && (
            <div className="anim-scale">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16, flexWrap:'wrap', gap:12 }}>
                <div>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:20, fontWeight:700 }}>{deptData.departmentName}</div>
                  <div className="fs-12 t-dim">{deptData.employeePayrolls?.length||0} active employees · {MONTHS[payslipMonth-1]} {payslipYear}</div>
                </div>
                {deptData.employeePayrolls?.length > 0 && (
                  <button className="btn btn-forest" disabled={downloading} onClick={() => downloadAll(deptData.employeePayrolls)}>
                    {downloading ? '⏳ Downloading…' : `↓ Download All (${deptData.employeePayrolls.length})`}
                  </button>
                )}
              </div>

              <div className="bento bento-4 mb-24">
                {[
                  { label:'Total Net Payroll', value:fmt(deptData.totalNetSalary),  tile:'tile-forest', light:true },
                  { label:'Avg Net Salary',    value:fmt(deptData.averageNetSalary), tile:'tile-amber',  light:false },
                  { label:'Total PF Deducted', value:fmt(deptData.totalPfDeduction), tile:'', light:false },
                  { label:'Headcount',         value:deptData.employeePayrolls?.length||0, tile:'', light:false },
                ].map(s => (
                  <div key={s.label} className={`tile ${s.tile}`} style={{ minHeight:90 }}>
                    <div className="flabel" style={{ opacity:.65, marginBottom:6, color:s.light?'rgba(255,255,255,.7)':undefined }}>{s.label}</div>
                    <div style={{ fontFamily:'var(--font-display)', fontSize:24, fontWeight:800, color:s.light?'white':'var(--ink)' }}>{s.value}</div>
                  </div>
                ))}
              </div>

              {deptData.employeePayrolls?.length > 0 && (
                <div className="table-shell">
                  <table>
                    <thead><tr><th>Employee</th><th>Gross</th><th>PF Deducted</th><th>Leave Days</th><th>Net Salary</th><th>Payslip</th></tr></thead>
                    <tbody>
                      {deptData.employeePayrolls.map(emp => (
                        <tr key={emp.employeeId}>
                          <td>
                            <div className="fw-7">{emp.employeeName}</div>
                            <div className="fs-12 t-dim">#{emp.employeeId} · {emp.designation||'—'}</div>
                          </td>
                          <td>{fmt(emp.grossSalary)}</td>
                          <td style={{ color:'#C53030' }}>{fmt(emp.pfDeduction)}</td>
                          <td>
                            {emp.leaveDays > 0
                              ? <span style={{ color:'var(--amber)', fontWeight:700 }}>{emp.leaveDays} day{emp.leaveDays>1?'s':''}</span>
                              : <span className="t-dim">—</span>}
                          </td>
                          <td className="fw-7" style={{ fontFamily:'var(--font-display)', fontSize:15, color:'var(--forest)' }}>{fmt(emp.netSalary)}</td>
                          <td>
                            <div style={{ display:'flex', gap:5 }}>
                              <button className="btn" style={{ fontSize:11, padding:'4px 8px' }} onClick={() => printPayslip(emp, payslipMonth, payslipYear)}>🖨</button>
                              <button className="btn btn-forest" style={{ fontSize:11, padding:'4px 8px' }} onClick={() => downloadPayslip(emp, payslipMonth, payslipYear)}>↓</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── All Payslips ── */}
      {mode === 'all' && (
        <div className="anim-up">
          {bulkLoading ? <Loader text="Loading payroll data…"/> : (
            <>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16, flexWrap:'wrap', gap:12 }}>
                <div>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:20, fontWeight:700 }}>All Payslips</div>
                  <div className="fs-13 t-mute mt-4">
                    {allPayrolls.length} eligible employees for {MONTHS[payslipMonth-1]} {payslipYear}
                    {allPayrolls.length < employees.filter(e=>e.status==='ACTIVE').length && (
                      <span style={{ marginLeft:8, color:'var(--amber)', fontSize:11 }}>
                        (some employees joined after this month)
                      </span>
                    )}
                  </div>
                </div>
                <button className="btn btn-terra" disabled={!allPayrolls.length || downloading}
                  onClick={() => downloadAll(allPayrolls)}>
                  {downloading ? '⏳ Downloading…' : `↓ Download All (${allPayrolls.length})`}
                </button>
              </div>

              {allPayrolls.length === 0 ? (
                <div className="tile tile-sand" style={{ textAlign:'center', padding:'48px 24px' }}>
                  <div style={{ fontSize:36, marginBottom:12 }}>📭</div>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:18, fontStyle:'italic', color:'var(--ink-mute)', marginBottom:6 }}>No payslips available</div>
                  <div className="fs-13 t-dim">No active employees had joined on or before {MONTHS[payslipMonth-1]} {payslipYear}</div>
                </div>
              ) : (
                <div className="table-shell">
                  <table>
                    <thead>
                      <tr><th>Employee</th><th>Joined</th><th>Basic</th><th>Gross</th><th>PF</th><th>Leave Days</th><th>Net Salary</th><th>Payslip</th></tr>
                    </thead>
                    <tbody>
                      {allPayrolls.map(emp => (
                        <tr key={emp.employeeId}>
                          <td>
                            <div className="fw-7">{emp.employeeName}</div>
                            <div className="fs-12 t-dim">#{emp.employeeId} · {emp.designation||'—'}</div>
                          </td>
                          <td className="fs-13 t-mute">{displayDate(emp.joiningDate)||'—'}</td>
                          <td>{fmt(emp.basicSalary)}</td>
                          <td>{fmt(emp.grossSalary)}</td>
                          <td style={{ color:'#C53030' }}>{fmt(emp.pfDeduction)}</td>
                          <td>
                            {emp.leaveDays > 0
                              ? <span style={{ color:'var(--amber)', fontWeight:700 }}>{emp.leaveDays}d</span>
                              : <span className="t-dim">0</span>}
                          </td>
                          <td className="fw-7" style={{ fontFamily:'var(--font-display)', fontSize:15, color:'var(--forest)' }}>{fmt(emp.netSalary)}</td>
                          <td>
                            <div style={{ display:'flex', gap:5 }}>
                              <button className="btn" style={{ fontSize:11, padding:'4px 8px' }} onClick={() => printPayslip(emp, payslipMonth, payslipYear)}>🖨</button>
                              <button className="btn btn-forest" style={{ fontSize:11, padding:'4px 8px' }} onClick={() => downloadPayslip(emp, payslipMonth, payslipYear)}>↓</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
