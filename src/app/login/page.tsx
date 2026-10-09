'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '', totpCode: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [requires2FA, setRequires2FA] = useState(false)
  const [qrCode, setQrCode] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [showManualKey, setShowManualKey] = useState(false)
  const [copiedKey, setCopiedKey] = useState(false)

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
        if (data.qrCode) setQrCode(data.qrCode)
        if (data.secretKey) setSecretKey(data.secretKey)
        setLoading(false)
        return
      }

      if (!res.ok) {
        setError(data.error || 'Login failed')
        setLoading(false)
        return
      }

      // Redirect based on role
      const role = data.user?.role
      if (role === 'ADMIN') router.push('/admin/dashboard')
      else if (role === 'HEADMASTER') router.push('/headmaster/dashboard')
      else if (role === 'TEACHER') router.push('/teacher/dashboard')
      else router.push('/dashboard')
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  const handleCopyKey = () => {
    if (!secretKey) return
    navigator.clipboard.writeText(secretKey)
    setCopiedKey(true)
    setTimeout(() => setCopiedKey(false), 2000)
  }

  return (
    <div className="min-h-screen bg-brand-pattern flex flex-col items-center justify-center p-4 relative font-sans">
      {/* Login Card */}
      <div className="card-elevated rounded-3xl w-full max-w-md p-8 relative z-10 bg-white shadow-2xl border border-slate-100">
        {/* Logo / Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#0f2744] to-[#1e40af] mb-3 shadow-md text-white">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-0.5">RCM Schools</h1>
          <p className="text-slate-500 text-xs font-semibold">Vellore District Management Portal</p>
        </div>

        {/* Role selection quick links */}
        {!requires2FA && (
          <div className="grid grid-cols-3 gap-2.5 mb-6">
            {[
              { label: 'Admin', icon: '🛡️', href: '/admin/login' },
              { label: 'Headmaster', icon: '👔', href: '/headmaster/login' },
              { label: 'Teacher', icon: '👨‍🏫', href: '/teacher/login' },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center gap-1 p-2.5 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-all text-center shadow-2xs"
              >
                <span className="text-lg">{item.icon}</span>
                <span className="text-xs text-slate-700 font-bold">{item.label}</span>
              </Link>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {!requires2FA ? (
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">User ID / Email</label>
                <input
                  id="email"
                  type="email"
                  required
                  className="input-field font-medium text-slate-800"
                  placeholder="name@rcmschools.in"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Password</label>
                <div className="relative">
                  <input
                    id="password"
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
            /* 2FA REAL AUTHENTICATOR APP SECTION */
            <div className="space-y-4 pt-1">
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-center space-y-2">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 text-white shadow-xs">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Scan Authenticator QR Code</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Scan this code with Google Authenticator or Microsoft Authenticator, then enter the 6-digit code.
                </p>

                {qrCode && (
                  <div className="bg-white p-2.5 rounded-2xl border border-blue-200 inline-block mx-auto">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrCode} alt="TOTP QR Code" className="w-36 h-36 mx-auto rounded-lg" />
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowManualKey(!showManualKey)}
                    className="text-[11px] font-bold text-blue-800 hover:text-blue-900 underline"
                  >
                    {showManualKey ? 'Hide Key' : 'Manual Setup Key'}
                  </button>
                  {showManualKey && secretKey && (
                    <div className="mt-2 p-2 bg-white rounded-lg border border-blue-200 flex items-center justify-between gap-1 text-left">
                      <code className="font-mono text-[10px] text-blue-900 font-bold break-all">{secretKey}</code>
                      <button
                        type="button"
                        onClick={handleCopyKey}
                        className="px-2 py-0.5 text-[10px] font-bold bg-blue-700 text-white rounded hover:bg-blue-800"
                      >
                        {copiedKey ? '✓' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5 text-center">
                  6-Digit Authenticator Code
                </label>
                <input
                  id="totpCode"
                  type="text"
                  maxLength={6}
                  required
                  className="input-field text-center text-2xl tracking-[0.6em] font-mono font-black text-slate-900 py-3 bg-slate-50 border-2 border-blue-600/40"
                  placeholder="000000"
                  value={form.totpCode}
                  onChange={(e) => setForm({ ...form, totpCode: e.target.value.replace(/\D/g, '') })}
                  autoFocus
                />
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setRequires2FA(false)
                    setForm({ ...form, totpCode: '' })
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
                >
                  ← Back to Email & Password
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

          <button id="login-btn" type="submit" className="btn-primary !py-3 rounded-xl font-bold shadow-md mt-2" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Signing in...
              </span>
            ) : requires2FA ? (
              'Verify Authenticator Code & Sign In'
            ) : (
              'Sign In'
            )}
          </button>
        </form>
      </div>

      <p className="text-center text-xs text-slate-400 mt-6 font-medium">
        © {new Date().getFullYear()} RCM Schools Vellore. All rights reserved.
      </p>
    </div>
  )
}
