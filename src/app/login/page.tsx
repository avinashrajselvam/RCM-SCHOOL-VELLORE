'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ThemeToggle } from '@/components/ThemeToggle'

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
    <div className="h-screen max-h-screen bg-slate-50 dark:bg-[#080f1d] flex flex-col justify-end p-2 sm:p-4 pb-2 sm:pb-3 lg:pb-3 lg:pl-8 lg:pr-3 xl:pr-5 relative font-sans overflow-hidden transition-colors">
      {/* Campus Background Watermark (Day & Night) */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Light Mode Daytime Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/campus-bg.jpg"
          alt="Campus Daytime Watermark"
          className="absolute inset-0 w-full h-full object-cover object-[25%_center] select-none transition-opacity duration-700 opacity-100 dark:opacity-0"
          style={{
            filter: 'brightness(1.1) contrast(1.05) saturate(1.1)',
          }}
        />
        {/* Dark Mode Nighttime Illuminated Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/campus-bg-dark.jpg"
          alt="Campus Nighttime Watermark"
          className="absolute inset-0 w-full h-full object-cover object-[25%_center] select-none transition-opacity duration-700 opacity-0 dark:opacity-100"
          style={{
            filter: 'brightness(1.05) contrast(1.1) saturate(1.15)',
          }}
        />
        {/* Subtle light/dark wash */}
        <div className="absolute inset-0 bg-white/10 dark:bg-slate-950/40 backdrop-blur-[0.2px] transition-colors duration-500" />
      </div>

      {/* Top Left Corner Brand Logo Badge */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 flex items-center gap-2.5 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs hover:shadow-xs transition-all">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="RCM Schools Logo"
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover shadow-2xs border border-slate-200 dark:border-slate-700"
        />
        <div className="hidden sm:block">
          <p className="text-[11px] font-black text-slate-900 dark:text-slate-100 leading-tight uppercase">RCM SCHOOLS</p>
          <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Vellore Diocese</p>
        </div>
      </div>

      {/* Top Right Corner Theme Toggle */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20">
        <ThemeToggle showLabel={true} align="right" />
      </div>

      {/* Login Container: centered on mobile, right-aligned on desktop, positioned comfortably below top building banner */}
      <div className="w-full flex flex-col items-center lg:items-end justify-end relative z-10 mt-auto mb-1 sm:mb-2 lg:mb-2.5 px-2 sm:px-4 lg:pr-1 xl:pr-2 2xl:pr-4">
        {/* Main Login Card */}
        <div className="card-elevated rounded-2xl w-full max-w-sm sm:max-w-[420px] p-4 sm:p-5 relative z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl border border-slate-100 dark:border-slate-800 transition-colors">
        {/* Header: Bishop (Left) • RCM Emblem (Center) • Manager (Right) */}
        <div className="text-center mb-2.5">
          <div className="flex items-center justify-center gap-3 sm:gap-4 mb-2">
            {/* Bishop Portrait (No text) */}
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-amber-200 shadow-sm flex-shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/bishop.png"
                alt="Patron Bishop"
                className="w-full h-full rounded-full object-cover"
              />
            </div>

            {/* Central RCM Schools Emblem */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-1 bg-white ring-3 ring-blue-600/20 shadow-md flex-shrink-0 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="RCM Schools Emblem"
                className="w-full h-full rounded-full object-cover"
              />
            </div>

            {/* Manager Portrait (No text) */}
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-amber-200 shadow-sm flex-shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/manager.png"
                alt="Education Secretary"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase leading-tight">RCM SCHOOLS</h1>
          <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">vellore diocese</p>
        </div>

        {/* Role selection quick links */}
        {!requires2FA && (
          <div className="grid grid-cols-3 gap-2 mb-3">
            <Link
              href="/admin/login"
              className="group flex flex-col items-center gap-1.5 p-2 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 hover:shadow-xs transition-all text-center shadow-2xs bg-slate-50/50"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-2xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
              </div>
              <span className="text-[11px] text-slate-800 font-bold group-hover:text-blue-900 transition-colors">Admin</span>
            </Link>

            <Link
              href="/headmaster/login"
              className="group flex flex-col items-center gap-1.5 p-2 rounded-xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 hover:shadow-xs transition-all text-center shadow-2xs bg-slate-50/50"
            >
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-all shadow-2xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 14v7" />
                </svg>
              </div>
              <span className="text-[11px] text-slate-800 font-bold group-hover:text-amber-900 transition-colors">Headmaster</span>
            </Link>

            <Link
              href="/teacher/login"
              className="group flex flex-col items-center gap-1.5 p-2 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 hover:shadow-xs transition-all text-center shadow-2xs bg-slate-50/50"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-2xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <span className="text-[11px] text-slate-800 font-bold group-hover:text-blue-900 transition-colors">Teacher</span>
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-2.5 text-xs">
          {!requires2FA ? (
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">User ID / Email</label>
                <input
                  id="email"
                  type="email"
                  required
                  className="input-field !py-2 !px-3 font-medium text-slate-800 text-xs sm:text-sm rounded-xl"
                  placeholder="name@rcmschools.in"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="input-field !py-2 !px-3 font-medium text-slate-800 pr-9 text-xs sm:text-sm rounded-xl"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-none p-1 transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
            <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-red-700 text-xs font-semibold flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <button id="login-btn" type="submit" className="btn-primary !py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md mt-1" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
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

        <div className="w-full max-w-sm sm:max-w-[420px] text-center mt-2 z-10">
          <div className="inline-block bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
            <p className="text-[11px] text-slate-800 dark:text-slate-200 font-bold leading-tight">
              © {new Date().getFullYear()} RCM Schools Vellore. All rights reserved.
            </p>
            <p className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold tracking-wide whitespace-nowrap mt-0.5">
              No: 34 Anna Salai, (Office Line), Vellore - 01
            </p>
          </div>
        </div>
      </div>

      {/* Discreet bottom page credit */}
      <div className="absolute bottom-1.5 right-3 z-10 pointer-events-none select-none">
        <span className="text-[8.5px] text-slate-400/30 dark:text-slate-500/25 font-medium tracking-wider">
          developed by trivin
        </span>
      </div>
    </div>
  )
}
