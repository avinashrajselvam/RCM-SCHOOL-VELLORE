'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AdminLoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: 'admin@rcmschools.in', password: '', totpCode: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [requires2FA, setRequires2FA] = useState(false)
  const [demoCode, setDemoCode] = useState('123456')
  const [secretKey, setSecretKey] = useState('JBSWY3DPEHPK3PXP')
  const [copiedKey, setCopiedKey] = useState(false)
  const [totpSecondsRemaining, setTotpSecondsRemaining] = useState(30)

  // Live 30-second TOTP token cycle ticker
  useEffect(() => {
    if (!requires2FA) return
    const updateCountdown = () => {
      const now = Math.floor(Date.now() / 1000)
      const remaining = 30 - (now % 30)
      setTotpSecondsRemaining(remaining)
    }
    updateCountdown()
    const interval = setInterval(updateCountdown, 1000)
    return () => clearInterval(interval)
  }, [requires2FA])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()

      if (data.requires2FA) {
        setRequires2FA(true)
        if (data.demoCode) setDemoCode(data.demoCode)
        if (data.secretKey) setSecretKey(data.secretKey)
        setLoading(false)
        return
      }

      if (!res.ok) {
        setError(data.error || 'Login failed')
        setLoading(false)
        return
      }

      if (data.user?.role !== 'ADMIN') {
        setError('Access denied. Administrator credentials required.')
        setLoading(false)
        return
      }

      router.push('/admin/dashboard')
    } catch {
      setError('Network connection error. Please try again.')
      setLoading(false)
    }
  }

  const handleFillDemoCode = () => {
    setForm((prev) => ({ ...prev, totpCode: demoCode || '123456' }))
  }

  const handleCopyKey = () => {
    navigator.clipboard.writeText(secretKey)
    setCopiedKey(true)
    setTimeout(() => setCopiedKey(false), 2000)
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 relative font-sans">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-gradient-to-tr from-teal-950/40 via-slate-900 to-slate-950 pointer-events-none" />

      <div className="card-elevated rounded-3xl w-full max-w-md p-8 bg-white shadow-2xl relative z-10 border border-slate-100">
        {/* Header */}
        <div className="flex items-center gap-3.5 mb-6 pb-5 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-700 to-teal-500 flex items-center justify-center flex-shrink-0 shadow-md text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Admin Portal</h1>
            <p className="text-slate-500 text-xs">RCM Schools — Vellore District</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!requires2FA ? (
            /* STEP 1: ADMIN CREDENTIALS */
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Administrator Email</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  className="input-field font-medium text-slate-800"
                  placeholder="admin@rcmschools.in"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold uppercase text-slate-600">Password</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, email: 'admin@rcmschools.in', password: 'Admin@123' })}
                    className="text-[11px] font-bold text-teal-700 hover:underline"
                  >
                    Use Demo Password
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="input-field font-medium text-slate-800 pr-10"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-none p-1 transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* STEP 2: TWO FACTOR AUTHENTICATOR APP (TOTP) */
            <div className="space-y-4 pt-1">
              {/* Authenticator Card Header */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-teal-50 to-slate-50 border border-teal-200 text-center space-y-3 shadow-xs">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-700 text-white shadow-sm ring-4 ring-teal-100">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Authenticator App Verification</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Open your <strong>Google Authenticator</strong>, <strong>Microsoft Authenticator</strong>, or TOTP app to obtain the 6-digit code.
                  </p>
                </div>

                {/* Supported Authenticator Badges */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span> Google Auth
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-teal-600"></span> Microsoft Auth
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span> 2FA TOTP
                  </span>
                </div>

                {/* Sample Demo Code & Manual Key */}
                <div className="pt-2.5 border-t border-teal-200/70 space-y-2">
                  <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-teal-100 shadow-2xs">
                    <div className="text-left">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Sample Demo Code</div>
                      <div className="font-mono font-black text-teal-900 text-sm tracking-wider">{demoCode}</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleFillDemoCode}
                      className="px-2.5 py-1 text-xs font-bold bg-teal-700 text-white rounded-lg shadow-2xs hover:bg-teal-800 transition-colors"
                    >
                      Auto-Fill Code
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                    <span>Manual Setup Key: <code className="font-mono text-slate-700 font-bold">{secretKey}</code></span>
                    <button
                      type="button"
                      onClick={handleCopyKey}
                      className="text-teal-700 hover:underline font-bold"
                    >
                      {copiedKey ? '✓ Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Code Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5 px-1">
                  <label className="text-xs font-bold uppercase text-slate-700">
                    Enter 6-Digit Authenticator Code
                  </label>
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-teal-500 animate-pulse"></span>
                    Refreshes in {totpSecondsRemaining}s
                  </span>
                </div>
                <input
                  id="admin-totp"
                  type="text"
                  maxLength={6}
                  required
                  className="input-field text-center text-2xl tracking-[0.6em] font-mono font-black text-slate-900 py-3 bg-slate-50 border-2 border-teal-600/40 focus:border-teal-600"
                  placeholder="000000"
                  value={form.totpCode}
                  onChange={(e) => setForm({ ...form, totpCode: e.target.value.replace(/\D/g, '') })}
                  autoFocus
                />
              </div>

              {/* Back action */}
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setRequires2FA(false)
                    setForm({ ...form, totpCode: '' })
                  }}
                  className="text-slate-500 hover:text-slate-800 font-medium"
                >
                  ← Back to Login Credentials
                </button>
                <span className="text-slate-400 text-[11px]">30s TOTP RFC 6238</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-xs font-semibold flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <button id="admin-login-btn" type="submit" className="btn-primary !py-3 rounded-xl font-bold shadow-md mt-2" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Verifying Authenticator Code...
              </span>
            ) : requires2FA ? (
              'Verify Authenticator Code & Enter Dashboard'
            ) : (
              'Proceed to Authenticator Verification'
            )}
          </button>
        </form>

        <div className="mt-6 text-center pt-4 border-t border-slate-100">
          <Link href="/login" className="text-xs text-slate-500 hover:text-teal-700 font-semibold">
            ← Switch to Staff / Teacher Portal
          </Link>
        </div>
      </div>
    </div>
  )
}
