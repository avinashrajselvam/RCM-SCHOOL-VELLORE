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
    <div className="min-h-screen bg-brand-pattern flex flex-col items-center justify-center p-4 py-8 relative font-sans">
      {/* Top Left Corner Brand Logo Badge */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-3 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="RCM Schools Logo"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shadow-xs border border-slate-200"
        />
        <div className="hidden sm:block">
          <p className="text-xs font-black text-slate-900 leading-tight">RCM Schools</p>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Vellore Diocese</p>
        </div>
      </div>

      {/* Mobile / Tablet Patron Top Bar */}
      <div className="flex lg:hidden items-center justify-between gap-3 mb-4 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-amber-200/80 shadow-md max-w-md w-full mt-14 sm:mt-10 z-10">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/bishop.png"
            alt="Bishop"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-amber-400 shadow-xs flex-shrink-0"
          />
          <div className="text-left overflow-hidden">
            <p className="text-[11px] font-black text-slate-900 truncate leading-tight">Most Rev. Dr. Ambrose</p>
            <p className="text-[9.5px] font-bold text-amber-800">Bishop & Patron</p>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-200" />

        <div className="flex items-center gap-2 text-right">
          <div className="text-right overflow-hidden">
            <p className="text-[11px] font-black text-slate-900 truncate leading-tight">Rev. Fr. Manager</p>
            <p className="text-[9.5px] font-bold text-blue-800">Edu. Secretary</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/manager.png"
            alt="Manager"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-amber-400 shadow-xs flex-shrink-0"
          />
        </div>
      </div>

      {/* 3-Column Dignified Layout: Bishop (Left) • Login Form (Center) • Manager (Right) */}
      <div className="flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-6 lg:gap-8 w-full max-w-6xl z-10 my-auto">
        
        {/* Left Side: Bishop Patron Card */}
        <div className="hidden lg:flex flex-col items-center justify-between text-center p-6 bg-white/95 backdrop-blur-md rounded-3xl border border-amber-200/80 shadow-xl w-64 xl:w-72 flex-shrink-0 transition-all hover:shadow-2xl">
          <div className="w-full flex flex-col items-center">
            <div className="relative mb-4">
              <div className="w-36 h-36 rounded-full p-1 bg-gradient-to-tr from-amber-400 via-amber-200 to-amber-500 shadow-lg mx-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/bishop.png"
                  alt="Most Rev. Dr. Ambrose Pitchaimuthu - Bishop of Vellore Diocese"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-600 to-amber-700 text-white text-[10px] font-black uppercase px-3 py-0.5 rounded-full shadow-md tracking-wider whitespace-nowrap">
                Patron & Bishop
              </span>
            </div>

            <h2 className="text-sm font-black text-slate-900 leading-snug mt-2">
              Most Rev. Dr. Ambrose Pitchaimuthu
            </h2>
            <p className="text-amber-800 font-bold text-xs mt-1">
              வேலூர் மறைமாவட்ட ஆயர்
            </p>
            <p className="text-slate-500 text-[11px] font-semibold mt-0.5">
              Bishop of Vellore Diocese
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-100 w-full text-center">
            <p className="text-[11px] font-medium text-slate-600 italic">
              &ldquo;அன்பும் அறிவும் ஒளிரட்டும்&rdquo;
            </p>
            <span className="inline-block mt-2 text-[10px] font-bold text-blue-900 bg-blue-50 px-3 py-0.5 rounded-full border border-blue-100">
              RCM Schools Patron
            </span>
          </div>
        </div>

        {/* Center: Main Login Card */}
        <div className="card-elevated rounded-3xl w-full max-w-md p-8 relative z-10 bg-white shadow-2xl border border-slate-100">
          {/* Logo / Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1 bg-white ring-4 ring-blue-600/20 shadow-lg mb-3 mx-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="RCM Schools Emblem"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-0.5">RCM Schools</h1>
            <p className="text-blue-950 font-bold text-xs">RCM பள்ளிகளின் ஆசிரியர் கூட்டணி</p>
            <p className="text-slate-500 text-[11px] font-semibold mt-0.5">Vellore District Management Portal</p>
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

      {/* Right Side: Manager Patron Card */}
      <div className="hidden lg:flex flex-col items-center justify-between text-center p-6 bg-white/95 backdrop-blur-md rounded-3xl border border-amber-200/80 shadow-xl w-64 xl:w-72 flex-shrink-0 transition-all hover:shadow-2xl">
        <div className="w-full flex flex-col items-center">
          <div className="relative mb-4">
            <div className="w-36 h-36 rounded-full p-1 bg-gradient-to-tr from-amber-400 via-amber-200 to-amber-500 shadow-lg mx-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/manager.png"
                alt="Rev. Fr. Manager - Diocesan Education Secretary"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-700 to-[#0f2744] text-white text-[10px] font-black uppercase px-3 py-0.5 rounded-full shadow-md tracking-wider whitespace-nowrap">
              Manager & Correspondent
            </span>
          </div>

          <h2 className="text-sm font-black text-slate-900 leading-snug mt-2">
            Rev. Fr. Manager
          </h2>
          <p className="text-blue-900 font-bold text-xs mt-1">
            மறைமாவட்ட கல்விச் செயலர்
          </p>
          <p className="text-slate-500 text-[11px] font-semibold mt-0.5">
            Diocesan Education Secretary
          </p>
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-100 w-full text-center">
          <p className="text-[11px] font-medium text-slate-600 italic">
            &ldquo;சேவையில் சிறந்த கல்வி&rdquo;
          </p>
          <span className="inline-block mt-2 text-[10px] font-bold text-blue-900 bg-blue-50 px-3 py-0.5 rounded-full border border-blue-100">
            RCM Educational Secretary
          </span>
        </div>
      </div>
    </div>

    <p className="text-center text-xs text-slate-400 mt-6 font-medium z-10">
      © {new Date().getFullYear()} RCM Schools Vellore. All rights reserved.
    </p>
  </div>
)
}
