import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate  = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate('/')
    } catch {
      setError('Invalid credentials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-shell">

      {/* LEFT PANEL */}
      <div className="login-art">
        <div className="login-art-headline">
          <div className="login-art-eyebrow">WorkNest HRMS</div>

          <div className="login-art-title">
            Where teams grow.
          </div>

          <div className="login-art-sub">
            Manage employees, payroll, and performance — effortlessly.
          </div>

          <div className="login-art-features">
            {[
              'Centralized Workforce Control',
              'Seamless Leave & Approval System',
              'Accurate Payroll Breakdown',
              'Actionable Real-Time Insights',
            ].map((f, i) => (
              <div
                key={f}
                className="login-art-feature slide-in"
                style={{ animationDelay: `${i * 0.3}s` }}
              >
                <div className="login-art-feature-dot" />
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="login-form-side">
        <div className="login-form-inner">

          <div className="login-wordmark">
            Human Resource Management System
          </div>

          <div className="login-heading">Welcome Back</div>
          <div className="login-sub">Sign in to your workspace</div>

          {error && <div className="login-error">⚠ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="fg">
              <label className="flabel">Username</label>
              <input
                className="finput"
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={e => {
                  setUsername(e.target.value)
                  setError('')
                }}
                required
              />
            </div>

            <div className="fg">
              <label className="flabel">Password</label>
              <div style={{ position:'relative' }}>
                <input
                  className="finput"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  style={{ paddingRight: 44 }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  style={{
                    position:'absolute',
                    right:12,
                    top:'50%',
                    transform:'translateY(-50%)',
                    background:'none',
                    border:'none',
                    cursor:'pointer'
                  }}
                  tabIndex={-1}
                >
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <button
              className="login-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Signing in…' : 'Sign in →'}
            </button>
          </form>

          <div className="login-hint">
            <strong>Need access?</strong>
            <br />
            Contact your HR administrator to get login credentials.
          </div>

        </div>
      </div>

    </div>
  )
}