import React, { useEffect, useState } from 'react'
import { getMyLeaveStatus, createLeave } from '../services/api'
import Modal from '../components/Modal'
import Toast from '../components/Toast'
import Loader from '../components/Loader'

const EMPTY = { startDate:'', endDate:'', leaveType:'SICK_LEAVE', reason:'' }

const TYPES = {
  SICK_LEAVE:   { icon:'🤒', label:'Sick Leave',   color:'var(--red)',   bg:'var(--red-soft)',   border:'#FFBCB0' },
  CASUAL_LEAVE: { icon:'🏖️', label:'Casual Leave', color:'#1565C0',     bg:'#E3F2FD',           border:'#90CAF9' },
  EARNED_LEAVE: { icon:'⭐', label:'Earned Leave',  color:'var(--green)', bg:'var(--green-soft)', border:'#A8D5C1' },
}

export default function MyLeavesPage() {
  const [leaves, setLeaves]   = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(false)
  const [form, setForm]       = useState(EMPTY)
  const [toast, setToast]     = useState(null)
  const [saving, setSaving]   = useState(false)
  const [filter, setFilter]   = useState('ALL')

  const load = async () => {
    setLoading(true)
    try { const r = await getMyLeaveStatus(); setLeaves(Array.isArray(r.data) ? r.data : []) }
    catch { setLeaves([]) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleSubmit = async e => {
    e.preventDefault(); setSaving(true)
    try {
      await createLeave(form)
      setToast({ msg:'Leave request submitted!', type:'success' })
      setModal(false); setForm(EMPTY); load()
    } catch (err) {
      setToast({ msg:err.response?.data?.message || 'Failed to submit', type:'error' })
    } finally { setSaving(false) }
  }

  const filtered = filter === 'ALL' ? leaves : leaves.filter(l => l.leaveStatus === filter)
  const counts = {
    total:    leaves.length,
    approved: leaves.filter(l=>l.leaveStatus==='APPROVED').length,
    pending:  leaves.filter(l=>l.leaveStatus==='PENDING').length,
    rejected: leaves.filter(l=>l.leaveStatus==='REJECTED').length,
  }

  if (loading) return <Loader />

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)}/>}

      <div className="ph anim-up">
        <div className="ph-left">
          <div className="ph-eyebrow">Time off</div>
          <div className="ph-title">My Leave</div>
          <div className="ph-sub">Apply and track your leave requests</div>
        </div>
        <div className="ph-actions">
          <button className="btn btn-terra" onClick={() => setModal(true)}>+ Request leave</button>
        </div>
      </div>

      {/* Stats */}
      <div className="bento bento-4 mb-24 anim-up">
        {[
          { label:'Total applied', val:counts.total,    bg:'white',             border:'var(--sand)',  text:'var(--ink)' },
          { label:'Approved',      val:counts.approved, bg:'var(--green-soft)', border:'#A8D5C1',      text:'var(--green)' },
          { label:'Pending',       val:counts.pending,  bg:'var(--amber-soft)', border:'#FFD59E',      text:'var(--amber)' },
          { label:'Rejected',      val:counts.rejected, bg:'var(--red-soft)',   border:'#FFBCB0',      text:'var(--red)' },
        ].map((s,i) => (
          <div key={s.label} className={`tile stat-tile anim-up stagger-${i+1}`} style={{ background:s.bg, borderColor:s.border }}>
            <div>
              <div className="stat-label" style={{ color:s.text, opacity:0.7 }}>{s.label}</div>
              <div className="stat-num" style={{ color:s.text, fontSize:48 }}>{s.val}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="chips mb-24 anim-up">
        {['ALL','PENDING','APPROVED','REJECTED'].map(f => (
          <div key={f} className={`chip ${filter===f?'active':''}`} onClick={() => setFilter(f)}>{f}</div>
        ))}
      </div>

      {/* Leave list */}
      {filtered.length === 0 ? (
        <div className="tile anim-up">
          <div className="empty">
            <div className="empty-glyph">{leaves.length === 0 ? '∅' : '—'}</div>
            <p>{leaves.length === 0 ? 'No leaves yet. Request your first one.' : 'No leaves match this filter.'}</p>
          </div>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {filtered.map((leave, i) => {
            const td = TYPES[leave.leaveType] || { icon:'📄', label:leave.leaveType, color:'var(--ink-mute)', bg:'var(--warm)', border:'var(--sand)' }
            const days = leave.startDate && leave.endDate
              ? Math.abs(new Date(leave.endDate) - new Date(leave.startDate)) / 86400000 + 1 : null
            return (
              <div key={leave.id} className={`tile anim-up stagger-${Math.min(i+1,6)}`} style={{ padding:'18px 22px', display:'flex', alignItems:'center', gap:16, background:td.bg, borderColor:td.border }}>
                <div style={{ width:44, height:44, borderRadius:12, background:'rgba(255,255,255,0.6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0, boxShadow:'var(--shadow-xs)' }}>
                  {td.icon}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:700, color:'var(--ink)', fontSize:14, marginBottom:3 }}>{td.label}</div>
                  <div style={{ fontSize:13, color:td.color, fontWeight:600 }}>
                    {leave.startDate} → {leave.endDate} {days ? <span style={{ opacity:0.6, fontWeight:500 }}>({days} day{days!==1?'s':''})</span> : null}
                  </div>
                  {leave.reason && <div style={{ fontSize:12, color:'var(--ink-mute)', marginTop:3, fontStyle:'italic' }}>{leave.reason}</div>}
                </div>
                <div style={{ flexShrink:0, display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
                  <span className={`badge badge-${leave.leaveStatus?.toLowerCase()}`}>{leave.leaveStatus}</span>
                  <span style={{ fontSize:11, color:'var(--ink-dim)' }}>#{leave.id}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <Modal title="Request time off" onClose={() => setModal(false)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
            <button className="btn btn-terra" form="leave-form" type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit request'}</button>
          </>}>
          <form id="leave-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="fg"><label className="flabel">Start date</label><input className="finput" type="date" required value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></div>
              <div className="fg"><label className="flabel">End date</label><input className="finput" type="date" required value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})}/></div>
            </div>
            <div className="fg">
              <label className="flabel">Leave type</label>
              <select className="fselect" value={form.leaveType} onChange={e=>setForm({...form,leaveType:e.target.value})}>
                <option value="SICK_LEAVE">🤒  Sick Leave</option>
                <option value="CASUAL_LEAVE">🏖️  Casual Leave</option>
                <option value="EARNED_LEAVE">⭐  Earned Leave</option>
              </select>
            </div>
            <div className="fg">
              <label className="flabel">Reason (optional)</label>
              <input className="finput" value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})} placeholder="Brief reason…"/>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
