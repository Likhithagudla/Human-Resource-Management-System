import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV = {
  ADMIN:    ['dashboard','employees','departments','leaves','payroll','reports'],
  CEO:      ['dashboard','employees','departments','payroll','reports'],
  MANAGER:  ['dashboard','employees','departments','leaves','payroll','reports'],
  EMPLOYEE: ['dashboard','my-leaves'],
}

const ITEMS = [
  { key:'dashboard',   label:'Overview',    path:'/' },
  { key:'employees',   label:'Employees',      path:'/employees' },
  { key:'departments', label:'Departments',       path:'/departments' },
  { key:'leaves',      label:'Leave',       path:'/leaves' },
  { key:'my-leaves',   label:'My Leave',    path:'/my-leaves' },
  { key:'payroll',     label:'Payroll',     path:'/payroll' },
  { key:'reports',     label:'Reports',     path:'/reports' },
]

const ROLE_BG = {
  ADMIN:    '#E65100',
  CEO:      '#4527A0',
  MANAGER:  '#1B5E20',
  EMPLOYEE: '#1A237E',
}

export default function TopNav() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const allowed = NAV[user?.role] || []
  const items = ITEMS.filter(i => allowed.includes(i.key))
  const initials = user?.username?.slice(0,2).toUpperCase() || '??'

  return (
    <nav className="topnav">
      <div className="topnav-brand" onClick={() => navigate('/')} style={{ cursor:'pointer' }}>
        <span className="topnav-brand-word">Aurora</span>
        <span className="topnav-brand-dot"/>
      </div>

      <div className="topnav-links">
        {items.map(item => (
          <button
            key={item.key}
            className={`topnav-link ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="topnav-right">
        <span className={`nav-badge ${user?.role}`}>{user?.role}</span>
        <div
          className="nav-avatar"
          style={{ background: ROLE_BG[user?.role] || '#333' }}
          title={user?.username}
        >
          {initials}
        </div>
        <button className="nav-logout" onClick={logout}>Sign out</button>
      </div>
    </nav>
  )
}
