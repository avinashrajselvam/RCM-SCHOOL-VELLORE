'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ThemeToggle } from '@/components/ThemeToggle'

export default function AdminLoginPage() {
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
        {/* Main Admin Login Card */}
        <div className="card-elevated rounded-2xl w-full max-w-sm sm:max-w-[420px] p-4 sm:p-5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl relative z-10 border border-slate-100 dark:border-slate-800 transition-colors">
        {/* Header: Bishop (Left) • RCM Emblem (Center) • Manager (Right) */}
        <div className="text-center mb-2.5">
          <div className="flex items-center justify-center gap-3 sm:gap-4 mb-2">
            {/* Bishop Portrait */}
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

            {/* Manager Portrait */}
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

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 mt-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            <span className="text-[11px] font-bold text-blue-900 tracking-wide">Admin Portal</span>
            <span className="text-[9px] font-black uppercase px-1 py-0.5 rounded bg-blue-600 text-white">Super Admin</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5 text-xs">
          {!requires2FA ? (
            /* STEP 1: ADMIN CREDENTIALS */
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Administrator Email</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  className="input-field !py-2 !px-3 font-medium text-slate-800 text-xs sm:text-sm rounded-xl"
                  placeholder="admin@rcmschools.in"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Password</label>
                <div className="relative">
                  <input
                    id="admin-password"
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
            /* STEP 2: REAL TWO FACTOR AUTHENTICATOR APP (TOTP) */
            <div className="space-y-4 pt-1">
              {/* Authenticator Card Header */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 border border-blue-200 text-center space-y-3 shadow-xs">
                <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-blue-700 text-white shadow-sm ring-4 ring-blue-100">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Scan Authenticator QR Code</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Open <strong>Google Authenticator</strong> or <strong>Microsoft Authenticator</strong> on your phone and scan the QR code below.
                  </p>
                </div>

                {/* Real QR Code Display */}
                {qrCode ? (
                  <div className="bg-white p-3 rounded-2xl border border-blue-200/80 shadow-xs inline-block mx-auto">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrCode}
                      alt="Authenticator QR Code"
                      className="w-40 h-40 mx-auto rounded-lg"
                    />
                  </div>
                ) : (
                  <div className="w-40 h-40 bg-slate-100 rounded-xl mx-auto flex items-center justify-center text-xs text-slate-400">
                    Loading QR Code...
                  </div>
                )}

                {/* Manual Setup Key Toggle */}
                <div className="pt-2 border-t border-blue-200/70">
                  <button
                    type="button"
                    onClick={() => setShowManualKey(!showManualKey)}
                    className="text-[11px] font-bold text-blue-800 hover:text-blue-900 underline flex items-center justify-center gap-1 mx-auto"
                  >
                    {showManualKey ? 'Hide Manual Setup Key' : "Can't scan? Use manual setup key"}
                  </button>

                  {showManualKey && secretKey && (
                    <div className="mt-2 p-2.5 bg-white rounded-xl border border-blue-200 text-left space-y-1">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Account Secret Key</div>
                      <div className="flex items-center justify-between gap-2">
                        <code className="font-mono text-xs font-bold text-blue-950 break-all select-all">{secretKey}</code>
                        <button
                          type="button"
                          onClick={handleCopyKey}
                          className="px-2 py-1 text-[11px] font-bold bg-blue-700 text-white rounded-md hover:bg-blue-800 transition-colors flex-shrink-0 shadow-2xs"
                        >
                          {copiedKey ? '✓ Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Code Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5 px-1">
                  <label className="text-xs font-bold uppercase text-slate-700">
                    Enter 6-Digit Authenticator Code
                  </label>
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                    Refreshes in {totpSecondsRemaining}s
                  </span>
                </div>
                <input
                  id="admin-totp"
                  type="text"
                  maxLength={6}
                  required
                  className="input-field text-center text-2xl tracking-[0.6em] font-mono font-black text-slate-900 py-3 bg-slate-50 border-2 border-blue-600/40 focus:border-blue-600"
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
                <span className="text-slate-400 text-[11px]">RFC 6238 TOTP</span>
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

          <button id="admin-login-btn" type="submit" className="btn-primary !py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md mt-1" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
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

        <div className="mt-3 text-center pt-2.5 border-t border-slate-100 dark:border-slate-800">
          <Link href="/login" className="text-xs text-slate-500 hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-400 font-semibold">
            ← Switch to Staff / Teacher Portal
          </Link>
        </div>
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
