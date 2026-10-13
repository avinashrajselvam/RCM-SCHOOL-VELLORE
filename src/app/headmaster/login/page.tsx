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
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 py-8 relative font-sans overflow-hidden">
      {/* Campus Background Watermark */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/campus-bg.jpg"
          alt="Campus Watermark"
          className="w-full h-full object-cover object-center select-none"
          style={{
            filter: 'brightness(1.28) contrast(1.08) saturate(1.1)',
            opacity: 0.38,
          }}
        />
        {/* Ambient deep tint for headmaster portal theme */}
        <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/85 via-slate-900/70 to-[#0c2038]/80" />
      </div>

      {/* Top Left Corner Brand Logo Badge */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-3 bg-slate-800/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="RCM Schools Logo"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shadow-xs border border-white/20"
        />
        <div className="hidden sm:block">
          <p className="text-xs font-black text-white leading-tight uppercase">RCM SCHOOLS</p>
          <p className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">Vellore Diocese</p>
        </div>
      </div>

      {/* Main Headmaster Login Card */}
      <div className="card-elevated rounded-3xl w-full max-w-md p-6 sm:p-8 bg-white shadow-2xl relative z-10 border border-slate-100 my-auto">
        {/* Header: Bishop (Left) • RCM Emblem (Center) • Manager (Right) */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-6 sm:gap-8 mb-4">
            {/* Bishop Portrait */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-amber-200 shadow-md flex-shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/bishop.png"
                alt="Patron Bishop"
                className="w-full h-full rounded-full object-cover"
              />
            </div>

            {/* Central RCM Schools Emblem */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-0.5 bg-white ring-4 ring-blue-600/20 shadow-lg flex-shrink-0 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="RCM Schools Emblem"
                className="w-full h-full rounded-full object-cover"
              />
            </div>

            {/* Manager Portrait */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-amber-200 shadow-md flex-shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/manager.png"
                alt="Education Secretary"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
          </div>

          <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">RCM SCHOOLS</h1>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">vellore diocese</p>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 mt-2.5">
            <span className="w-2 h-2 rounded-full bg-amber-600"></span>
            <span className="text-xs font-bold text-amber-900 tracking-wide">Headmaster Login</span>
            <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500 text-white">HM Portal</span>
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

      <p className="text-center text-xs text-slate-400 mt-6 font-medium z-10">
        © {new Date().getFullYear()} RCM Schools Vellore. All rights reserved.
      </p>
    </div>
  )
}
