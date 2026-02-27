import React, { useEffect, useState, useCallback } from 'react'
import { getAllLeaves, approveLeave, rejectLeave, getLeaveSummary } from '../services/api'
import Modal from '../components/Modal'
import Toast from '../components/Toast'
import Loader from '../components/Loader'

const TYPE_DISPLAY = {
  SICK_LEAVE:   { icon:'🤒', label:'Sick Leave',   color:'var(--red)',   bg:'var(--red-soft)' },
  CASUAL_LEAVE: { icon:'🏖️', label:'Casual Leave', color:'#1565C0',     bg:'#E3F2FD' },
  EARNED_LEAVE: { icon:'⭐', label:'Earned Leave',  color:'var(--green)', bg:'var(--green-soft)' },
}

export default function LeavesPage() {
  const [leaves, setLeaves]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [filter, setFilter]     = useState('ALL')
  const [toast, setToast]       = useState(null)
  const [summaryId, setSummaryId] = useState('')
  const [summary, setSummary]   = useState(null)
  const [showSummary, setShowSummary] = useState(false)
  const [acting, setActing]     = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await getAllLeaves(); setLeaves(r.data) }
    catch { setToast({ msg:'Failed to load', type:'error' }) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const handleApprove = async id => {
    setActing(id)
    try { await approveLeave(id); setToast({ msg:'Leave approved ✓', type:'success' }); load() }
    catch { setToast({ msg:'Failed', type:'error' }) }
    finally { setActing(null) }
  }

  const handleReject = async id => {
    setActing(id)
    try { await rejectLeave(id); setToast({ msg:'Leave rejected', type:'success' }); load() }
    catch { setToast({ msg:'Failed', type:'error' }) }
    finally { setActing(null) }
  }

  const handleSummary = async e => {
    e.preventDefault()
    try { const r = await getLeaveSummary(summaryId); setSummary(r.data); setShowSummary(true) }
    catch { setToast({ msg:'No summary found for that employee', type:'error' }) }
  }

  const filtered = leaves.filter(l => filter === 'ALL' || l.leaveStatus === filter)

  const counts = {
    ALL: leaves.length,
    PENDING: leaves.filter(l=>l.leaveStatus==='PENDING').length,
    APPROVED: leaves.filter(l=>l.leaveStatus==='APPROVED').length,
    REJECTED: leaves.filter(l=>l.leaveStatus==='REJECTED').length,
  }

  if (loading) return <Loader />

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)}/>}

      <div className="ph anim-up">
        <div className="ph-left">
          <div className="ph-eyebrow">Requests</div>
          <div className="ph-title">Leave</div>
          <div className="ph-sub">{counts.ALL} total · {counts.PENDING} need attention</div>
        </div>
      </div>

      {/* Stats row */}
      <div className="bento bento-4 mb-24 anim-up">
        {[
          { label:'Total', val:counts.ALL,      bg:'white',               border:'var(--sand)',  text:'var(--ink)' },
          { label:'Pending', val:counts.PENDING, bg:'var(--amber-soft)',   border:'#FFD59E',      text:'var(--amber)', pulse: counts.PENDING > 0 },
          { label:'Approved', val:counts.APPROVED, bg:'var(--green-soft)', border:'#A8D5C1',      text:'var(--green)' },
          { label:'Rejected', val:counts.REJECTED, bg:'var(--red-soft)',   border:'#FFBCB0',      text:'var(--red)' },
        ].map((s,i) => (
          <div key={s.label} className={`tile stat-tile anim-up stagger-${i+1}`} style={{ background:s.bg, borderColor:s.border, position:'relative' }}>
            {s.pulse && <div style={{ position:'absolute', top:16, right:16, width:8, height:8, background:'var(--amber)', borderRadius:'50%', boxShadow:'0 0 0 3px rgba(180,83,9,0.2)', animation:'pulse 1.5s infinite' }}/>}
            <div>
              <div className="stat-label" style={{ color:s.text, opacity:0.7 }}>{s.label}</div>
              <div className="stat-num" style={{ color:s.text, fontSize:48 }}>{s.val}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary lookup */}
      <div className="tile tile-sand mb-24 anim-up">
        <div style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700, color:'var(--ink)', marginBottom:14, letterSpacing:'-0.02em' }}>
          Employee leave summary
        </div>
        <form onSubmit={handleSummary} style={{ display:'flex', gap:12, alignItems:'flex-end' }}>
          <div className="fg" style={{ flex:1, marginBottom:0 }}>
            <label className="flabel">Employee ID</label>
            <input className="finput" type="number" value={summaryId} onChange={e=>setSummaryId(e.target.value)} placeholder="Enter employee ID…" required/>
          </div>
          <button className="btn btn-outline" type="submit">Look up</button>
        </form>
      </div>

      {/* Filter */}
      <div className="chips mb-24 anim-up">
        {['ALL','PENDING','APPROVED','REJECTED'].map(f => (
          <div key={f} className={`chip ${filter===f?'active':''}`} onClick={() => setFilter(f)}>
            {f} · {counts[f]}
          </div>
        ))}
      </div>

      {/* Leave rows */}
      {filtered.length === 0 ? (
        <div className="tile"><div className="empty"><div className="empty-glyph">—</div><p>No {filter !== 'ALL' ? filter.toLowerCase() : ''} leave requests</p></div></div>
      ) : (
        <div className="tile anim-up" style={{ padding:0 }}>
          {filtered.map((leave, i) => {
            const td = TYPE_DISPLAY[leave.leaveType] || { icon:'📄', label:leave.leaveType, color:'var(--ink-mute)', bg:'var(--warm)' }
            const days = leave.startDate && leave.endDate
              ? Math.abs(new Date(leave.endDate) - new Date(leave.startDate)) / 86400000 + 1 : null
            const isActing = acting === leave.id
            return (
              <div key={leave.id} className={`leave-row anim-up stagger-${Math.min(i+1,6)}`} style={{ padding:'16px 24px' }}>
                <div className="leave-icon" style={{ background:td.bg }}>
                  {td.icon}
                </div>
                <div className="leave-info">
                  <div className="leave-type">{td.label}</div>
                  <div className="leave-dates">
                    {leave.employeeName || `EMP-${leave.employeeId}`} · {leave.startDate} → {leave.endDate}{days ? ` (${days}d)` : ''}
                  </div>
                </div>
                <span className={`badge badge-${leave.leaveStatus?.toLowerCase()}`}>
                  {leave.leaveStatus}
                </span>
                {leave.leaveStatus === 'PENDING' && (
                  <div className="leave-actions">
                    <button className="btn btn-success btn-sm" disabled={isActing} onClick={() => handleApprove(leave.id)}>
                      {isActing ? '…' : 'Approve'}
                    </button>
                    <button className="btn btn-danger btn-sm" disabled={isActing} onClick={() => handleReject(leave.id)}>
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {showSummary && summary && (
        <Modal title={`Leave Summary — EMP #${summaryId}`} onClose={() => setShowSummary(false)}>
          {Object.entries(summary).map(([k,v]) => (
            <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--sand)' }}>
              <div className="fw-7 t-mute fs-13" style={{ textTransform:'capitalize' }}>{k.replace(/_/g,' ')}</div>
              <div className="fw-7 t-ink">{String(v)}</div>
            </div>
          ))}
        </Modal>
      )}
    </div>
  )
}
