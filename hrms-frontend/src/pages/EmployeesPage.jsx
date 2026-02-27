import React, { useEffect, useState, useCallback } from 'react'
import { getAllEmployees, getAllDepartments, createEmployee, updateEmployee, deleteEmployee, createManager } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import Toast from '../components/Toast'
import Loader from '../components/Loader'
import { normalizeDate, displayDate } from '../utils/dateUtils'

const EMPTY = { name:'', email:'', designation:'', joiningDate:'', salary:'', status:'ACTIVE', department_id:'' }
const EMPTY_MGR = { name:'', email:'', salary:'', joiningDate:'', status:'ACTIVE' }
const AVATAR_COLORS = ['#B5622B','#2D4A3E','#6B3A6B','#1A3A6B','#6B4A1A','#3A6B4A','#6B1A3A','#1A6B6B']
function avatarColor(name) { return AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length] }

export default function EmployeesPage() {
  const { user } = useAuth()
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [mgrForm, setMgrForm] = useState(EMPTY_MGR)
  const [editId, setEditId] = useState(null)
  const [toast, setToast] = useState(null)
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [view, setView] = useState('cards')
  const canEdit = ['ADMIN','CEO','MANAGER'].includes(user?.role)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [er, dr] = await Promise.all([getAllEmployees(), getAllDepartments().catch(() => ({ data: [] }))])
      setEmployees(er.data)
      setDepartments(dr.data || [])
    } catch { setToast({ msg:'Failed to load employees', type:'error' }) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY); setEditId(null); setModal('form') }
  const openMgr    = () => { setMgrForm(EMPTY_MGR); setModal('manager') }
  const openEdit   = emp => {
    setForm({
      name: emp.name || '',
      email: emp.email || '',
      designation: emp.designation || '',
      joiningDate: normalizeDate(emp.joiningDate) || '',   // handles array [2026,2,11] OR string "2026-02-11"
      salary: emp.salary || '',
      status: emp.status || 'ACTIVE',
      department_id: emp.department_id || ''
    })
    setEditId(emp.employee_id)
    setModal('form')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        email: form.email,
        designation: form.designation,
        joiningDate: form.joiningDate || null,
        salary: form.salary ? Number(form.salary) : null,
        status: form.status,
        department_id: form.department_id ? Number(form.department_id) : null
      }
      console.log('Payload:++++++++++++++++++++++', payload)
      if (editId) {
        await updateEmployee(editId, payload)
        setToast({ msg: 'Employee updated successfully!', type:'success' })
      } else {
        await createEmployee(payload)
        setToast({ msg: 'Employee added to the department!', type:'success' })
      }
      setModal(null)
      load()
    } catch(err) {
      setToast({ msg: err?.response?.data?.message || 'Operation failed. Please check all fields.', type:'error' })
    } finally { setSaving(false) }
  }

  const handleMgr = async e => {
    e.preventDefault()
    setSaving(true)
    try {
      await createManager({
        name: mgrForm.name,
        email: mgrForm.email,
        designation: 'Manager',
        salary: Number(mgrForm.salary),
        joiningDate: mgrForm.joiningDate || null,
        status: 'ACTIVE'
      })
      setToast({ msg:'Manager created successfully!', type:'success' })
      setModal(null)
      load()
    } catch(err) {
      setToast({ msg: err?.response?.data?.message || 'Failed to create manager', type:'error' })
    } finally { setSaving(false) }
  }

  const handleDelete = async emp => {
    if (!confirm(`Deactivate ${emp.name}? They will be marked inactive.`)) return
    try {
      await deleteEmployee(emp.employee_id)
      setToast({ msg:'Employee deactivated', type:'success' })
      load()
    } catch { setToast({ msg:'Failed to deactivate', type:'error' }) }
  }

  const filtered = employees.filter(e =>
    (e.name?.toLowerCase() || '').includes(search.toLowerCase()) ||
    (e.email?.toLowerCase() || '').includes(search.toLowerCase()) ||
    (e.designation?.toLowerCase() || '').includes(search.toLowerCase()) ||
    (e.departmentName?.toLowerCase() || '').includes(search.toLowerCase())
  )

  if (loading) return <Loader />

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)}/>}

      <div className="ph anim-up">
        <div className="ph-left">
          <div className="ph-eyebrow">Your Department</div>
          <div className="ph-title">Employee</div>
          <div className="ph-sub">{employees.length} Department members · {employees.filter(e=>e.status==='ACTIVE').length} active</div>
        </div>
        {canEdit && (
          <div className="ph-actions">
            {user?.role === 'CEO' && <button className="btn btn-outline" onClick={openMgr}>+ Add Manager</button>}
            <button className="btn btn-terra" onClick={openCreate}>+ Add Employee</button>
          </div>
        )}
      </div>

      <div className="row-between mb-24 anim-up">
        <div style={{ flex:1, maxWidth:340, position:'relative' }}>
          <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--ink-dim)', fontSize:16 }}>⌕</span>
          <input className="finput" style={{ paddingLeft:36 }} placeholder="Search name, email, role, department…"
            value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <div className="chips">
          <div className={`chip ${view==='cards'?'active':''}`} onClick={() => setView('cards')}>Cards</div>
          <div className={`chip ${view==='table'?'active':''}`} onClick={() => setView('table')}>Table</div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="tile anim-up" style={{ textAlign:'center', padding:'48px 24px' }}>
          <div style={{ fontSize:40, marginBottom:12 }}>🔍</div>
          <div style={{ fontFamily:'var(--font-display)', fontSize:18, fontStyle:'italic', color:'var(--ink-mute)' }}>No employees match your search</div>
        </div>
      ) : view === 'cards' ? (
        <div className="bento bento-4 anim-up">
          {filtered.map((emp, i) => (
            <div key={emp.employee_id} className={`emp-card anim-up stagger-${Math.min(i+1,6)}`}>
              <div className="emp-avatar" style={{ background: avatarColor(emp.name) }}>
                {emp.name?.slice(0,2).toUpperCase()}
              </div>
              <div className="emp-name">{emp.name}</div>
              <div className="emp-role">{emp.designation || 'No designation'}</div>
              <div style={{ fontSize:12, color:'var(--ink-dim)', marginBottom:4 }}>{emp.email}</div>
              {emp.departmentName && (
                <div style={{ fontSize:11, color:'var(--terra)', fontWeight:700, marginBottom:8, background:'var(--amber-soft)', padding:'2px 8px', borderRadius:999, display:'inline-block' }}>
                  {emp.departmentName}
                </div>
              )}
              <div className="emp-meta" style={{ marginTop:8 }}>
                <span className={`badge badge-${emp.status==='ACTIVE'?'approved':'rejected'}`}>{emp.status}</span>
                {emp.salary && (
                  <span style={{ fontSize:12, fontWeight:700, color:'var(--terra)', fontFamily:'var(--font-display)' }}>
                    ₹{Number(emp.salary).toLocaleString()}
                  </span>
                )}
              </div>
              {normalizeDate(emp.joiningDate) && (
                <div style={{ fontSize:11, color:'var(--ink-dim)', marginTop:6 }}>
                  Joined: {displayDate(emp.joiningDate)}
                </div>
              )}
              {canEdit && (
                <div style={{ display:'flex', gap:6, marginTop:14 }}>
                  <button className="btn btn-outline btn-sm" style={{ flex:1 }} onClick={() => openEdit(emp)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(emp)}>✕</button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="table-shell anim-up">
          <table>
            <thead>
              <tr>
                <th>Employee</th><th>Designation</th><th>Department</th><th>Salary</th><th>Joined</th><th>Status</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map(emp => (
                <tr key={emp.employee_id}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:32, height:32, borderRadius:8, background:avatarColor(emp.name), display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, color:'white', flexShrink:0 }}>
                        {emp.name?.slice(0,2).toUpperCase()}
                      </div>
                      <div>
                        <div className="fw-7 t-ink">{emp.name}</div>
                        <div className="fs-12 t-dim">{emp.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{emp.designation || <span className="t-dim">—</span>}</td>
                  <td>{emp.departmentName || <span className="t-dim">—</span>}</td>
                  <td className="fw-7" style={{ fontFamily:'var(--font-display)', color:'var(--terra)' }}>
                    {emp.salary ? `₹${Number(emp.salary).toLocaleString()}` : '—'}
                  </td>
                  <td className="fs-13 t-mute">{displayDate(emp.joiningDate) || '—'}</td>
                  <td><span className={`badge badge-${emp.status==='ACTIVE'?'approved':'rejected'}`}>{emp.status}</span></td>
                  {canEdit && (
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(emp)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(emp)}>Deactivate</button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Employee Create/Edit Modal */}
      {modal === 'form' && (
        <Modal title={editId ? `Edit — ${form.name}` : 'Add to your department'} onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-terra" form="emp-form" type="submit" disabled={saving}>
              {saving ? 'Saving…' : editId ? 'Save Changes' : 'Add Employee'}
            </button>
          </>}>
          <form id="emp-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="fg">
                <label className="flabel">Full name *</label>
                <input className="finput" required value={form.name}
                  onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="Jane Doe"/>
              </div>
              <div className="fg">
                <label className="flabel">Email *</label>
                <input className="finput" type="email" required value={form.email}
                  onChange={e => setForm(f => ({...f, email: e.target.value}))} placeholder="jane@company.com"/>
              </div>
            </div>
            <div className="form-row">
              <div className="fg">
                <label className="flabel">Designation</label>
                <input className="finput" value={form.designation}
                  onChange={e => setForm(f => ({...f, designation: e.target.value}))} placeholder="Software Engineer"/>
              </div>
              <div className="fg">
                <label className="flabel">Salary (₹) *</label>
                <input className="finput" type="number" required min="1" value={form.salary}
                  onChange={e => setForm(f => ({...f, salary: e.target.value}))} placeholder="60000"/>
              </div>
            </div>
            <div className="form-row">
              <div className="fg">
                <label className="flabel">Joining Date</label>
                <input className="finput" type="date" value={form.joiningDate}
                  onChange={e => setForm(f => ({...f, joiningDate: e.target.value}))}/>
              </div>
              <div className="fg">
                <label className="flabel">Status</label>
                <select className="finput" value={form.status}
                  onChange={e => setForm(f => ({...f, status: e.target.value}))}>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>
            <div className="fg">
              <label className="flabel">Department</label>
              <select className="finput" value={form.department_id}
                onChange={e => setForm(f => ({...f, department_id: e.target.value}))}>
                <option value="">— No department —</option>
                {departments.map(d => (
                  <option key={d.department_id} value={d.department_id}>{d.name}</option>
                ))}
              </select>
            </div>
          </form>
        </Modal>
      )}

      {/* Manager Create Modal */}
      {modal === 'manager' && (
        <Modal title="Add a Manager" onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-forest" form="mgr-form" type="submit" disabled={saving}>
              {saving ? 'Creating…' : 'Add Manager'}
            </button>
          </>}>
          <form id="mgr-form" onSubmit={handleMgr}>
            <div className="form-row">
              <div className="fg">
                <label className="flabel">Full name *</label>
                <input className="finput" required value={mgrForm.name}
                  onChange={e => setMgrForm(f => ({...f, name: e.target.value}))} placeholder="John Smith"/>
              </div>
              <div className="fg">
                <label className="flabel">Email *</label>
                <input className="finput" type="email" required value={mgrForm.email}
                  onChange={e => setMgrForm(f => ({...f, email: e.target.value}))} placeholder="john@company.com"/>
              </div>
            </div>
            <div className="form-row">
              <div className="fg">
                <label className="flabel">Salary (₹) *</label>
                <input className="finput" type="number" required min="1" value={mgrForm.salary}
                  onChange={e => setMgrForm(f => ({...f, salary: e.target.value}))} placeholder="80000"/>
              </div>
              <div className="fg">
                <label className="flabel">Joining Date</label>
                <input className="finput" type="date" value={mgrForm.joiningDate}
                  onChange={e => setMgrForm(f => ({...f, joiningDate: e.target.value}))}/>
              </div>
            </div>
            <div style={{ background:'var(--amber-soft)', border:'1px solid var(--amber)', borderRadius:'var(--r-sm)', padding:'10px 14px', fontSize:12, color:'var(--amber)', marginTop:4 }}>
              ℹ️ Default login password will be <strong>bisag</strong>. Manager will be able to login with their email.
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
