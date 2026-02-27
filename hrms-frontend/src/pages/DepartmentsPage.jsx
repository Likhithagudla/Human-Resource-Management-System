import React, { useEffect, useState, useCallback } from 'react'
import { getAllDepartments, createDepartment, getDepartmentEmployees, assignManagerToDepartment, getDepartmentPayroll } from '../services/api'
import Modal from '../components/Modal'
import Toast from '../components/Toast'
import Loader from '../components/Loader'

const DEPT_ACCENTS = [
  { bg:'#FFF3E0', border:'#FFCC80', icon:'🔬', iconBg:'#FFE0B2' },
  { bg:'#E8F5E9', border:'#A5D6A7', icon:'💻', iconBg:'#C8E6C9' },
  { bg:'#EDE7F6', border:'#CE93D8', icon:'🎨', iconBg:'#E1BEE7' },
  { bg:'#E3F2FD', border:'#90CAF9', icon:'📊', iconBg:'#BBDEFB' },
  { bg:'#FBE9E7', border:'#FFAB91', icon:'🤝', iconBg:'#FFCCBC' },
  { bg:'#F1F8E9', border:'#C5E1A5', icon:'⚙️', iconBg:'#DCEDC8' },
]

export default function DepartmentsPage() {
  const [depts, setDepts]                 = useState([])
  const [loading, setLoading]             = useState(true)
  const [modal, setModal]                 = useState(null)
  const [selected, setSelected]           = useState(null)
  const [deptEmps, setDeptEmps]           = useState([])
  const [deptPayroll, setDeptPayroll]     = useState(null)
  const [createName, setCreateName]       = useState('')
  const [assignDeptId, setAssignDeptId]   = useState('')
  const [assignEmpId, setAssignEmpId]     = useState('')
  const [toast, setToast]                 = useState(null)
  const [saving, setSaving]               = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await getAllDepartments(); setDepts(r.data) }
    catch (err) { setToast({ msg:'Failed to load departments', type:'error' }) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const openDetail = async dept => {
    setSelected(dept); setDeptEmps([]); setDeptPayroll(null); setModal('detail')
    const [emps, payroll] = await Promise.allSettled([getDepartmentEmployees(dept.department_id), getDepartmentPayroll(dept.department_id)])
    setDeptEmps(emps.status === 'fulfilled' ? emps.value.data : [])
    setDeptPayroll(payroll.status === 'fulfilled' ? payroll.value.data : null)
  }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true)
    try { await createDepartment({ name: createName }); setToast({ msg:'Department created!', type:'success' }); setModal(null); setCreateName(''); load() }
    catch { setToast({ msg:'Failed', type:'error' }) }
    finally { setSaving(false) }
  }

  const handleAssign = async e => {
    e.preventDefault(); setSaving(true)
    try { await assignManagerToDepartment(assignDeptId, assignEmpId); setToast({ msg:'Manager assigned!', type:'success' }); setModal(null); load() }
    catch { setToast({ msg:'Failed to assign', type:'error' }) }
    finally { setSaving(false) }
  }

  if (loading) return <Loader />

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)}/>}

      <div className="ph anim-up">
        <div className="ph-left">
          <div className="ph-eyebrow">Structure</div>
          <div className="ph-title">Departments</div>
          <div className="ph-sub">{depts.length} departments in your organization</div>
        </div>
        <div className="ph-actions">
          <button className="btn btn-outline" onClick={() => setModal('assign')}>Assign manager</button>
          <button className="btn btn-terra" onClick={() => setModal('create')}>+ New department</button>
        </div>
      </div>

      {depts.length === 0 ? (
        <div className="tile anim-up">
          <div className="empty"><div className="empty-glyph">0</div><p>No departments created yet</p></div>
        </div>
      ) : (
        <div className="bento bento-3 anim-up">
          {depts.map((dept, i) => {
            const style = DEPT_ACCENTS[i % DEPT_ACCENTS.length]
            return (
              <div
                key={dept.department_id}
                className={`dept-card anim-up stagger-${Math.min(i+1,6)}`}
                style={{ background: style.bg, borderColor: style.border }}
                onClick={() => openDetail(dept)}
              >
                <div className="dept-icon" style={{ background: style.iconBg }}>{style.icon}</div>
                <div className="dept-name">{dept.name}</div>
                <div className="dept-meta">
                  <div>Dept #{dept.department_id}</div>
                  <div>{dept.manager_id ? `Manager: EMP-${dept.manager_id}` : 'No manager assigned'}</div>
                  <div>{dept.employees?.length || 0} members</div>
                </div>
                <div className="dept-arrow">→</div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create */}
      {modal === 'create' && (
        <Modal title="Create a new department" onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-terra" form="dept-form" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create department'}</button>
          </>}>
          <form id="dept-form" onSubmit={handleCreate}>
            <div className="fg"><label className="flabel">Department name</label><input className="finput" required value={createName} onChange={e=>setCreateName(e.target.value)} placeholder="e.g. Engineering, Product, HR…" autoFocus/></div>
          </form>
        </Modal>
      )}

      {/* Assign */}
      {modal === 'assign' && (
        <Modal title="Assign manager to department" onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-forest" form="assign-form" type="submit" disabled={saving}>{saving ? '…' : 'Assign'}</button>
          </>}>
          <form id="assign-form" onSubmit={handleAssign}>
            <div className="form-row">
              <div className="fg"><label className="flabel">Department ID</label><input className="finput" type="number" required value={assignDeptId} onChange={e=>setAssignDeptId(e.target.value)} placeholder="1"/></div>
              <div className="fg"><label className="flabel">Employee ID (Manager)</label><input className="finput" type="number" required value={assignEmpId} onChange={e=>setAssignEmpId(e.target.value)} placeholder="2"/></div>
            </div>
          </form>
        </Modal>
      )}

      {/* Detail */}
      {modal === 'detail' && selected && (
        <Modal title={selected.name} onClose={() => setModal(null)}>
          <div style={{ marginBottom:20 }}>
            <div style={{ display:'flex', gap:20, flexWrap:'wrap', marginBottom:16 }}>
              <div>
                <div className="flabel">Department ID</div>
                <div className="fw-7 t-terra fs-serif" style={{ fontSize:18 }}>#{selected.department_id}</div>
              </div>
              <div>
                <div className="flabel">Manager</div>
                <div className="fw-7 t-ink fs-14">{selected.manager_id ? `EMP-${selected.manager_id}` : <span className="t-dim">Unassigned</span>}</div>
              </div>
            </div>
          </div>

          {deptPayroll && (
            <div style={{ background:'var(--warm)', borderRadius:'var(--r)', border:'1.5px solid var(--sand)', marginBottom:20, overflow:'hidden' }}>
              <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--sand)' }}>
                <div className="fw-7 fs-13 t-mute" style={{ textTransform:'uppercase', letterSpacing:'0.08em' }}>Payroll summary</div>
              </div>
              <div className="form-row" style={{ padding:'16px 16px', gap:12 }}>
                <div>
                  <div className="flabel">Total net</div>
                  <div className="fs-serif fw-7" style={{ fontSize:20, color:'var(--forest)' }}>₹{deptPayroll.totalNetSalary?.toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <div className="flabel">Average net</div>
                  <div className="fs-serif fw-7" style={{ fontSize:20, color:'var(--terra)' }}>₹{deptPayroll.averageNetSalary?.toLocaleString('en-IN')}</div>
                </div>
              </div>
            </div>
          )}

          <div className="fw-7 fs-13 t-mute mb-16" style={{ textTransform:'uppercase', letterSpacing:'0.08em' }}>
            Members ({deptEmps.length})
          </div>
          {deptEmps.length === 0
            ? <p className="t-dim fs-13">No members in this department yet</p>
            : deptEmps.map(e => (
              <div key={e.employee_id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--sand)' }}>
                <div>
                  <div className="fw-7 t-ink">{e.name}</div>
                  <div className="fs-12 t-mute">{e.designation || e.email}</div>
                </div>
                <span className={`badge badge-${e.status?.toLowerCase()}`}>{e.status}</span>
              </div>
            ))
          }
        </Modal>
      )}
    </div>
  )
}
