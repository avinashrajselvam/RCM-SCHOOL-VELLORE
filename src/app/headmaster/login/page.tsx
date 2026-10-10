'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function HeadmasterLoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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
      if (!res.ok) {
        setError(data.error || 'Login failed')
        setLoading(false)
        return
      }
      if (data.user?.role !== 'HEADMASTER') {
        setError('Access denied. Headmaster credentials required.')
        setLoading(false)
        return
      }
      router.push('/headmaster/dashboard')
    } catch {
      setError('Network connection error. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 py-8 relative font-sans">
      {/* Background Ambient Glow */}
      <div className="absolute inset-0 bg-gradient-to-tr from-blue-950/50 via-slate-900 to-[#0c2038] pointer-events-none" />

      {/* Top Left Corner Brand Logo Badge */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-3 bg-slate-800/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="RCM Schools Logo"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shadow-xs border border-white/20"
        />
        <div className="hidden sm:block">
          <p className="text-xs font-black text-white leading-tight">RCM Schools</p>
          <p className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">Headmaster Portal</p>
        </div>
      </div>

      {/* Mobile / Tablet Patron Top Bar */}
      <div className="flex lg:hidden items-center justify-between gap-3 mb-4 bg-slate-800/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 shadow-lg max-w-md w-full mt-14 sm:mt-10 z-10">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/bishop.png"
            alt="Bishop"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-amber-400 shadow-xs flex-shrink-0"
          />
          <div className="text-left overflow-hidden">
            <p className="text-[11px] font-black text-white truncate leading-tight">Most Rev. Dr. Ambrose</p>
            <p className="text-[9.5px] font-bold text-amber-400">Bishop & Patron</p>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-700" />

        <div className="flex items-center gap-2 text-right">
          <div className="text-right overflow-hidden">
            <p className="text-[11px] font-black text-white truncate leading-tight">Rev. Fr. Manager</p>
            <p className="text-[9.5px] font-bold text-blue-300">Edu. Secretary</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/manager.png"
            alt="Manager"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-amber-400 shadow-xs flex-shrink-0"
          />
        </div>
      </div>

      {/* 3-Column Dignified Layout: Bishop (Left) • HM Form (Center) • Manager (Right) */}
      <div className="flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-6 lg:gap-8 w-full max-w-6xl z-10 my-auto">
        
        {/* Left Side: Bishop Patron Card */}
        <div className="hidden lg:flex flex-col items-center justify-between text-center p-6 bg-slate-800/90 backdrop-blur-md rounded-3xl border border-white/10 shadow-2xl w-64 xl:w-72 flex-shrink-0 transition-all hover:border-amber-400/40">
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
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-[10px] font-black uppercase px-3 py-0.5 rounded-full shadow-md tracking-wider whitespace-nowrap">
                Patron & Bishop
              </span>
            </div>

            <h2 className="text-sm font-black text-white leading-snug mt-2">
              Most Rev. Dr. Ambrose Pitchaimuthu
            </h2>
            <p className="text-amber-400 font-bold text-xs mt-1">
              வேலூர் மறைமாவட்ட ஆயர்
            </p>
            <p className="text-slate-400 text-[11px] font-semibold mt-0.5">
              Bishop of Vellore Diocese
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-700/80 w-full text-center">
            <p className="text-[11px] font-medium text-slate-300 italic">
              &ldquo;அன்பும் அறிவும் ஒளிரட்டும்&rdquo;
            </p>
            <span className="inline-block mt-2 text-[10px] font-bold text-amber-300 bg-amber-400/10 px-3 py-0.5 rounded-full border border-amber-400/20">
              Diocese of Vellore
            </span>
          </div>
        </div>

        {/* Center: Headmaster Login Card */}
        <div className="card-elevated rounded-3xl w-full max-w-md p-8 bg-white shadow-2xl relative z-10 border border-slate-100">
          {/* Brand Header */}
          <div className="flex items-center gap-3.5 mb-6 pb-5 border-b border-slate-100">
            <div className="w-14 h-14 rounded-full p-0.5 bg-white ring-2 ring-amber-500/30 flex items-center justify-center flex-shrink-0 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="RCM Schools Emblem"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Headmaster Login</h1>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">HM Portal</span>
              </div>
              <p className="text-blue-900 font-bold text-xs mt-0.5">RCM பள்ளிகளின் ஆசிரியர் கூட்டணி</p>
              <p className="text-slate-500 text-[11px]">Vellore • Tiruvannamalai • Tirupattur • Ranipet</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Headmaster Email Address</label>
              <input
                id="hm-email"
                type="email"
                required
                className="input-field font-medium text-slate-800"
                placeholder="headmaster@rcmschools.in"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold uppercase text-slate-600">Password</label>
              </div>
              <div className="relative">
                <input
                  id="hm-password"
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

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-xs font-semibold flex items-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <button
              id="hm-login-btn"
              type="submit"
              className="btn-primary !py-3 rounded-xl font-bold shadow-md mt-2"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In as Headmaster'
              )}
            </button>
          </form>

          <div className="mt-6 text-center pt-4 border-t border-slate-100">
            <Link href="/login" className="text-xs text-slate-500 hover:text-blue-700 font-semibold">
              ← Back to main login
            </Link>
          </div>
        </div>

        {/* Right Side: Manager Patron Card */}
        <div className="hidden lg:flex flex-col items-center justify-between text-center p-6 bg-slate-800/90 backdrop-blur-md rounded-3xl border border-white/10 shadow-2xl w-64 xl:w-72 flex-shrink-0 transition-all hover:border-amber-400/40">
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
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-600 to-[#0f2744] text-white text-[10px] font-black uppercase px-3 py-0.5 rounded-full shadow-md tracking-wider whitespace-nowrap">
                Manager & Correspondent
              </span>
            </div>

            <h2 className="text-sm font-black text-white leading-snug mt-2">
              Rev. Fr. Manager
            </h2>
            <p className="text-amber-400 font-bold text-xs mt-1">
              மறைமாவட்ட கல்விச் செயலர்
            </p>
            <p className="text-slate-400 text-[11px] font-semibold mt-0.5">
              Diocesan Education Secretary
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-700/80 w-full text-center">
            <p className="text-[11px] font-medium text-slate-300 italic">
              &ldquo;சேவையில் சிறந்த கல்வி&rdquo;
            </p>
            <span className="inline-block mt-2 text-[10px] font-bold text-amber-300 bg-amber-400/10 px-3 py-0.5 rounded-full border border-amber-400/20">
              RCM Educational Secretary
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
