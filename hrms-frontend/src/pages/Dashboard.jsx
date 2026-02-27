import React, { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { getAllEmployees, getAllDepartments, getAllLeaves, getTodayLeaves, getAnalyticsOverview } from '../services/api'
import Loader from '../components/Loader'

function BarMini({ data, colorVar = '--terra' }) {
  if (!data?.length) return null
  const max = Math.max(...data.map(d => Number(d.value) || 0), 1)
  return (
    <div style={{ display:'flex', alignItems:'flex-end', gap:6, height:60 }}>
      {data.map((d, i) => {
        const h = Math.max(4, (Number(d.value) / max) * 50)
        return (
          <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
            <div style={{ fontSize:9, color:'var(--ink-mute)', fontWeight:700 }}>{d.value}</div>
            <div style={{ width:'100%', height:`${h}px`, background:`var(${colorVar})`, borderRadius:'3px 3px 0 0', opacity:0.8 }}/>
            <div style={{ fontSize:8, color:'var(--ink-dim)', textAlign:'center', lineHeight:1.1, maxWidth:40, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }} title={d.label}>{d.label}</div>
          </div>
        )
      })}
    </div>
  )
}

function DonutMini({ data, size = 100 }) {
  if (!data?.length) return null
  const total = data.reduce((s, d) => s + (Number(d.value) || 0), 0)
  if (!total) return null
  const COLORS = ['#B45309','#2E7D5E','#C53030','#3B5BDB']
  let cum = 0; const R = 35, cx = size/2, cy = size/2, sw = 16
  const segs = data.map((d, i) => {
    const pct = Number(d.value) / total
    const stroke = 2 * Math.PI * R * pct
    const offset = 2 * Math.PI * R * (1 - cum)
    cum += pct
    return { ...d, stroke, offset, color: COLORS[i % COLORS.length] }
  })
  return (
    <div style={{ display:'flex', alignItems:'center', gap:12 }}>
      <svg width={size} height={size} style={{ flexShrink:0 }}>
        {segs.map((s,i) => (
          <circle key={i} cx={cx} cy={cy} r={R} fill="none" stroke={s.color} strokeWidth={sw}
            strokeDasharray={`${s.stroke} ${2*Math.PI*R}`} strokeDashoffset={s.offset}
            transform={`rotate(-90 ${cx} ${cy})`}/>
        ))}
        <text x={cx} y={cy+4} textAnchor="middle" style={{ fontSize:13, fontWeight:800, fill:'var(--ink)', fontFamily:'var(--font-display)' }}>{total}</text>
      </svg>
      <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
        {segs.map((s,i) => (
          <div key={i} style={{ display:'flex', alignItems:'center', gap:5 }}>
            <div style={{ width:7, height:7, borderRadius:2, background:s.color, flexShrink:0 }}/>
            <div style={{ fontSize:11, color:'var(--ink-mute)' }}>{s.label} <span style={{ fontWeight:700, color:'var(--ink)' }}>{s.value}</span></div>
          </div>
        ))}
      </div>
    </div>
  )
}

function LiveClock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])
  return <span style={{ fontFamily:'var(--font-display)', fontSize:13, color:'var(--terra)', fontWeight:700 }}>{time.toLocaleTimeString('en-IN')}</span>
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [todayLeaves, setTodayLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const isPrivileged = ['ADMIN','CEO','MANAGER'].includes(user?.role)

  const load = useCallback(async () => {
    setError(null)
    try {
      if (!isPrivileged) { setData({ basic:true }); setLoading(false); return }

      // Load employees & departments (always)
      const [empsRes, deptsRes] = await Promise.all([getAllEmployees(), getAllDepartments()])
      const e = empsRes.data || []

      // Load leaves & today's leaves (admin/manager only, but graceful fail)
      let leavesData = [], todayData = []
      if (['ADMIN','MANAGER'].includes(user?.role)) {
        const [lvRes, tdRes] = await Promise.allSettled([getAllLeaves(), getTodayLeaves()])
        if (lvRes.status === 'fulfilled') leavesData = lvRes.value.data || []
        if (tdRes.status === 'fulfilled') todayData = tdRes.value.data || []
      }

      setData({
        total: e.length,
        active: e.filter(x => x.status === 'ACTIVE').length,
        inactive: e.filter(x => x.status !== 'ACTIVE').length,
        depts: (deptsRes.data || []).length,
        pending:  leavesData.filter(l => l.leaveStatus === 'PENDING').length,
        approved: leavesData.filter(l => l.leaveStatus === 'APPROVED').length,
        rejected: leavesData.filter(l => l.leaveStatus === 'REJECTED').length,
      })
      setTodayLeaves(todayData)

      // Analytics is optional — don't fail if it errors
      try {
        const an = await getAnalyticsOverview()
        setAnalytics(an.data)
      } catch(e) { /* analytics optional */ }

      setLastRefresh(new Date())
    } catch(err) {
      setError('Failed to load dashboard data. Please check your connection.')
      console.error('Dashboard load error:', err)
    } finally {
      setLoading(false)
    }
  }, [user, isPrivileged])

  useEffect(() => { if (user) load() }, [user, load])
  useEffect(() => {
    if (!isPrivileged) return
    const iv = setInterval(load, 30000)
    return () => clearInterval(iv)
  }, [isPrivileged, load])

  if (loading) return <Loader />

  const todayStr = new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' })
  const fmt = n => n != null ? `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits:0 })}` : '—'

  return (
    <div>
      <div className="ph anim-up">
        <div className="ph-left">
          <div className="ph-eyebrow" style={{ display:'flex', alignItems:'center', gap:12 }}>
            {todayStr}
            <span style={{ display:'inline-flex', alignItems:'center', gap:5, background:'var(--green-soft)', padding:'2px 10px', borderRadius:999, fontSize:11, fontWeight:700, color:'var(--green)' }}>
              <span style={{ width:6, height:6, borderRadius:'50%', background:'var(--green)', display:'inline-block', animation:'pulse 1.5s infinite' }}/> LIVE
            </span>
            <LiveClock />
          </div>
          <div className="ph-title">Good {greeting()}, <em>{user?.username?.split('@')[0]}</em></div>
          <div className="ph-sub">· Auto-refreshes every 30s · Last updated {lastRefresh.toLocaleTimeString()}</div>
        </div>
        {isPrivileged && (
          <button className="btn btn-terra" onClick={load} style={{ fontSize:12, padding:'8px 16px' }}>↻ Refresh</button>
        )}
      </div>

      {error && (
        <div className="tile anim-up mb-24" style={{ background:'var(--red-soft)', border:'1px solid var(--red)', padding:'16px 20px' }}>
          <div style={{ color:'var(--red)', fontWeight:700 }}>⚠ {error}</div>
          <button className="btn" style={{ marginTop:10, fontSize:12 }} onClick={load}>Retry</button>
        </div>
      )}

      {isPrivileged && data && (
        <>
          {/* KPI Cards */}
          <div className="bento bento-4 mb-24">
            <div className="tile tile-hero stat-tile anim-up" style={{ gridColumn:'span 2' }}>
              <div className="stat-blob" style={{ background:'white' }}/>
              <div>
                <div className="stat-label" style={{ color:'rgba(255,255,255,0.65)' }}>Total Employees</div>
                <div className="stat-num white">{data.total}</div>
                <div className="stat-sub" style={{ color:'rgba(255,255,255,0.5)' }}>{data.active} active · {data.inactive} inactive</div>
              </div>
              <div style={{ fontFamily:'var(--font-display)', fontSize:64, fontStyle:'italic', fontWeight:900, color:'rgba(255,255,255,0.12)', position:'absolute', right:24, bottom:16, lineHeight:1, userSelect:'none' }}>People</div>
            </div>
            <div className="tile tile-forest stat-tile anim-up stagger-1">
              <div className="stat-blob" style={{ background:'white' }}/>
              <div>
                <div className="stat-label" style={{ color:'rgba(255,255,255,0.6)' }}>Departments</div>
                <div className="stat-num white">{data.depts}</div>
                <div className="stat-sub" style={{ color:'rgba(255,255,255,0.45)' }}>departments</div>
              </div>
            </div>
            <div className="tile tile-amber stat-tile anim-up stagger-2">
              <div>
                <div className="stat-label" style={{ color:'var(--amber)', opacity:0.8 }}>Leave Queue</div>
                <div className="stat-num amber">{data.pending}</div>
                <div className="stat-sub" style={{ color:'var(--amber)', opacity:0.6 }}>awaiting approval</div>
              </div>
              {data.pending > 0 && <div style={{ position:'absolute', top:16, right:16, width:10, height:10, borderRadius:'50%', background:'var(--amber)', boxShadow:'0 0 0 4px rgba(180,83,9,0.2)', animation:'pulse 1.5s infinite' }}/>}
            </div>
            <div className="tile tile-green stat-tile anim-up stagger-3" style={{ gridColumn:'span 2' }}>
              <div>
                <div className="stat-label" style={{ color:'var(--green)', opacity:0.8 }}>Active Today</div>
                <div className="stat-num forest">{Math.max(0, data.active - todayLeaves.length)}</div>
                <div className="stat-sub" style={{ color:'var(--green)', opacity:0.6 }}>{todayLeaves.length} on leave today</div>
              </div>
            </div>
            <div className="tile stat-tile anim-up stagger-4" style={{ gridColumn:'span 2' }}>
              <div>
                <div className="stat-label">Approved Leaves</div>
                <div className="stat-num terra">{data.approved}</div>
                <div className="stat-sub">total approved this cycle</div>
              </div>
            </div>
          </div>

          {/* Analytics Charts */}
          {analytics && (
            <>
              <div style={{ fontFamily:'var(--font-display)', fontSize:20, fontWeight:700, letterSpacing:'-0.02em', color:'var(--ink)', marginBottom:16 }} className="anim-up">
                Live Analytics
              </div>
              <div className="bento bento-4 mb-24">
                {/* Payroll KPI */}
                <div className="tile anim-up" style={{ gridColumn:'span 2' }}>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, marginBottom:4 }}>Monthly Payroll</div>
                  <div style={{ fontSize:28, fontWeight:800, fontFamily:'var(--font-display)', color:'var(--forest)', letterSpacing:'-0.03em', marginBottom:10 }}>{fmt(analytics.totalMonthlyPayroll)}</div>
                  <div style={{ display:'flex', gap:20 }}>
                    <div><div className="fs-11 t-dim">Avg Net</div><div style={{ fontWeight:700, fontSize:13 }}>{fmt(analytics.averageSalary)}</div></div>
                    <div><div className="fs-11 t-dim">Highest</div><div style={{ fontWeight:700, fontSize:13, color:'var(--green)' }}>{fmt(analytics.highestSalary)}</div></div>
                    <div><div className="fs-11 t-dim">Lowest</div><div style={{ fontWeight:700, fontSize:13, color:'var(--amber)' }}>{fmt(analytics.lowestSalary)}</div></div>
                  </div>
                </div>

                {/* Salary slabs bar */}
                <div className="tile anim-up stagger-1" style={{ gridColumn:'span 2' }}>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, marginBottom:12 }}>Salary Distribution</div>
                  <BarMini data={analytics.salarySlabs?.map(s => ({ label: s.range, value: s.count }))} colorVar="--terra" />
                </div>

                {/* Leave donut */}
                <div className="tile anim-up stagger-2" style={{ gridColumn:'span 2' }}>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, marginBottom:12 }}>Leave Status</div>
                  <DonutMini data={[
                    { label:'Pending',  value: analytics.pendingLeaves  },
                    { label:'Approved', value: analytics.approvedLeaves },
                    { label:'Rejected', value: analytics.rejectedLeaves },
                  ]} />
                </div>

                {/* Dept headcount bar */}
                <div className="tile anim-up stagger-3" style={{ gridColumn:'span 2' }}>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, marginBottom:12 }}>Dept Headcount</div>
                  <BarMini data={analytics.deptHeadcounts?.map(d => ({ label: d.department, value: d.count }))} colorVar="--forest" />
                </div>
              </div>

              {/* Dept payroll table */}
              {analytics.deptPayrollSummary?.length > 0 && (
                <div className="anim-up mb-24">
                  <div style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700, marginBottom:12 }}>Department Payroll</div>
                  <div className="table-shell">
                    <table>
                      <thead><tr><th>Department</th><th>Active</th><th>Total Net Payroll</th><th>Avg Net Salary</th></tr></thead>
                      <tbody>
                        {analytics.deptPayrollSummary.map((d, i) => {
                          const hc = analytics.deptHeadcounts?.find(h => h.department === d.department)
                          return (
                            <tr key={i}>
                              <td className="fw-7">{d.department}</td>
                              <td>{hc?.count ?? '—'}</td>
                              <td style={{ color:'var(--forest)', fontWeight:700, fontFamily:'var(--font-display)' }}>{fmt(d.totalNet)}</td>
                              <td>{fmt(d.avgNet)}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Today's leaves */}
          {todayLeaves.length > 0 ? (
            <div className="anim-up">
              <div className="row-between mb-16">
                <div>
                  <div style={{ fontFamily:'var(--font-display)', fontSize:20, fontWeight:700, color:'var(--ink)', letterSpacing:'-0.02em' }}>On leave today</div>
                  <div className="fs-13 t-mute mt-4">{todayLeaves.length} absent</div>
                </div>
              </div>
              <div className="table-shell">
                <table>
                  <thead><tr><th>#</th><th>Employee</th><th>Leave Start</th><th>Leave End</th><th>Type</th><th>Status</th></tr></thead>
                  <tbody>
                    {todayLeaves.map(l => (
                      <tr key={l.id}>
                        <td className="t-mute fs-13">{l.id}</td>
                        <td><div className="fw-7">{l.employeeName || `EMP-${l.employeeId}`}</div></td>
                        <td>{l.startDate}</td>
                        <td>{l.endDate}</td>
                        <td>{l.leaveType?.replace('_LEAVE','') || '—'}</td>
                        <td><span className="badge badge-approved">{l.leaveStatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="tile tile-sand anim-up" style={{ textAlign:'center', padding:'32px 24px' }}>
              <div style={{ fontFamily:'var(--font-display)', fontSize:18, fontStyle:'italic', color:'var(--ink-mute)', marginBottom:4 }}>All clear today</div>
              <div className="fs-13 t-dim">No approved leaves — full attendance expected.</div>
            </div>
          )}
        </>
      )}

      {/* Employee view */}
      {!isPrivileged && (
        <div className="bento bento-2 anim-up">
          <div className="tile" style={{ padding:'36px 32px' }}>
            <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:700, letterSpacing:'-0.02em', marginBottom:8, color:'var(--ink)' }}>
              Hello, <em style={{ color:'var(--terra)' }}>{user?.username}</em>
            </div>
            <div className="t-mute fs-14" style={{ marginBottom:20, lineHeight:1.6 }}>
              You're signed in as an Employee. Use the <strong>My Leave</strong> tab to view and request time off.
            </div>
            <div className="badge badge-info">EMPLOYEE ACCESS</div>
          </div>
          <div className="tile tile-hero" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:180 }}>
            <div style={{ fontFamily:'var(--font-display)', fontSize:72, fontStyle:'italic', fontWeight:300, color:'rgba(255,255,255,0.3)', userSelect:'none' }}>Hi.</div>
          </div>
        </div>
      )}
    </div>
  )
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'
}
