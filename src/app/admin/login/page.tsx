'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AdminLoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: 'admin@rcmschools.in', password: '', totpCode: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [requires2FA, setRequires2FA] = useState(false)
  const [demoOtp, setDemoOtp] = useState('123456')
  const [resendCountdown, setResendCountdown] = useState(0)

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
        if (data.demoOtp) setDemoOtp(data.demoOtp)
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

  const handleFillDemoOtp = () => {
    setForm((prev) => ({ ...prev, totpCode: '123456' }))
  }

  const handleResendOtp = () => {
    setResendCountdown(30)
    setError('')
    const interval = setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)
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
                <input
                  id="admin-password"
                  type="password"
                  required
                  className="input-field font-medium text-slate-800"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </>
          ) : (
            /* STEP 2: TWO FACTOR AUTHENTICATION (OTP) */
            <div className="space-y-4 pt-1">
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-center space-y-2">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-teal-600 text-white shadow-xs">
                  🔐
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Two-Factor Authentication</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  A one-time verification code (OTP) has been dispatched for administrator authentication.
                </p>

                {/* Sample Demo OTP Helper Badge */}
                <div className="pt-2 border-t border-teal-200/60 flex items-center justify-between">
                  <span className="text-xs font-semibold text-teal-950">
                    Sample Demo OTP: <strong className="font-mono text-teal-900 text-sm">{demoOtp}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleFillDemoOtp}
                    className="px-2.5 py-1 text-xs font-bold bg-teal-700 text-white rounded-lg shadow-2xs hover:bg-teal-800"
                  >
                    Auto-Fill OTP
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5 text-center">
                  Enter 6-Digit OTP Code
                </label>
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

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setRequires2FA(false)
                    setForm({ ...form, totpCode: '' })
                  }}
                  className="text-slate-500 hover:text-slate-700 font-medium"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  disabled={resendCountdown > 0}
                  onClick={handleResendOtp}
                  className="font-bold text-teal-700 hover:underline disabled:opacity-50"
                >
                  {resendCountdown > 0 ? `Resend OTP in ${resendCountdown}s` : 'Resend Code'}
                </button>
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
                Verifying...
              </span>
            ) : requires2FA ? (
              'Verify OTP & Enter Admin Dashboard'
            ) : (
              'Proceed to Two-Factor Verification'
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
