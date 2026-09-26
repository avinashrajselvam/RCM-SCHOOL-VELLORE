'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '', totpCode: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [requires2FA, setRequires2FA] = useState(false)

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

  return (
    <div className="min-h-screen bg-brand-pattern flex flex-col items-center justify-center p-4 relative">
      {/* Login Card */}
      <div className="card-elevated rounded-xl w-full max-w-md p-8 relative z-10">
        {/* Logo / Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-teal-600 mb-4 shadow-sm">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-1">RCM Schools</h1>
          <p className="text-slate-500 text-sm">Vellore — Management System</p>
        </div>

        {/* Role selection links */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'Admin', icon: '🛡️', href: '/admin/login' },
            { label: 'Headmaster', icon: '🏫', href: '/headmaster/login' },
            { label: 'Teacher', icon: '👨‍🏫', href: '/teacher/login' },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-slate-200 hover:border-teal-500 hover:bg-teal-50 transition-all text-center"
            >
              <span className="text-xl">{item.icon}</span>
              <span className="text-xs text-slate-600 font-medium">{item.label}</span>
            </Link>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
            <input
              id="email"
              type="email"
              required
              className="input-field"
              placeholder="admin@rcmschools.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
            <input
              id="password"
              type="password"
              required
              className="input-field"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          {requires2FA && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                🔐 Two-Factor Authentication Code
              </label>
              <input
                id="totpCode"
                type="text"
                maxLength={6}
                className="input-field text-center text-lg tracking-[0.5em] font-mono font-bold"
                placeholder="000000"
                value={form.totpCode}
                onChange={(e) => setForm({ ...form, totpCode: e.target.value.replace(/\D/g, '') })}
                autoFocus
              />
              <p className="text-xs text-slate-500 mt-1.5 text-center">Enter the 6-digit code from your authenticator app</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3 text-red-600 text-sm flex items-start gap-2">
              <svg className="w-5 h-5 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <button id="login-btn" type="submit" className="btn-primary mt-4" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Signing in...
              </span>
            ) : (
              requires2FA ? 'Verify & Sign In' : 'Sign In'
            )}
          </button>
        </form>
      </div>
      
      <p className="text-center text-xs text-slate-400 mt-8">
        © {new Date().getFullYear()} RCM Schools Vellore. All rights reserved.
      </p>
    </div>
  )
}
