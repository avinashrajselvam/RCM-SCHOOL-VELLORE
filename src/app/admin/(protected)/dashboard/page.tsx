'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface DashboardStats {
  totalBlocks: number
  totalSchools: number
  totalTeachers: number
  totalStudents: number
  presentToday: number
  absentToday: number
  documentsExpiringSoon: number
  recentAuditLogs: Array<{ id: string; action: string; description: string; createdAt: string }>
  blockSummary: Array<{ id: string; name: string; schoolCount: number; teacherCount: number; studentCount: number }>
}

const statCards = [
  { key: 'totalBlocks', label: 'Total Blocks', icon: '🗺️', color: 'from-indigo-500 to-purple-600', href: '/admin/blocks' },
  { key: 'totalSchools', label: 'Total Schools', icon: '🏫', color: 'from-blue-500 to-cyan-600', href: '/admin/schools' },
  { key: 'totalTeachers', label: 'Total Teachers', icon: '👨‍🏫', color: 'from-violet-500 to-pink-600', href: '/admin/teachers' },
  { key: 'totalStudents', label: 'Total Students', icon: '🎓', color: 'from-emerald-500 to-teal-600', href: '/admin/students' },
]

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/dashboard')
      .then((r) => r.json())
      .then((data) => {
        setStats(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-slate-400">
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading dashboard...
        </div>
      </div>
    )
  }

  const attendanceRate = stats && (stats.presentToday + stats.absentToday) > 0
    ? Math.round((stats.presentToday / (stats.presentToday + stats.absentToday)) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">Welcome back! Here's what's happening across RCM Schools.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link key={card.key} href={card.href} className="stat-card group cursor-pointer">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">{card.label}</p>
                <p className="text-3xl font-bold text-white mt-2">
                  {stats ? (stats as any)[card.key] : '—'}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-xl`}>
                {card.icon}
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1 text-xs text-slate-500 group-hover:text-indigo-400 transition-colors">
              View all →
            </div>
          </Link>
        ))}
      </div>

      {/* Attendance + Expiry row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's Attendance */}
        <div className="stat-card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold">Today's Attendance</h3>
            <Link href="/admin/attendance" className="text-xs text-indigo-400 hover:text-indigo-300">View details →</Link>
          </div>
          <div className="flex items-center gap-6">
            {/* Circular progress */}
            <div className="relative w-24 h-24 flex-shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="36" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                <circle
                  cx="48" cy="48" r="36" fill="none"
                  stroke="url(#attendanceGrad)" strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 36}`}
                  strokeDashoffset={`${2 * Math.PI * 36 * (1 - attendanceRate / 100)}`}
                  style={{ transition: 'stroke-dashoffset 1s ease' }}
                />
                <defs>
                  <linearGradient id="attendanceGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#ec4899" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white font-bold text-lg">{attendanceRate}%</span>
              </div>
            </div>
            <div className="space-y-3 flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-slate-400 text-sm">Present</span>
                </div>
                <span className="text-white font-semibold">{stats?.presentToday ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-400" />
                  <span className="text-slate-400 text-sm">Absent</span>
                </div>
                <span className="text-white font-semibold">{stats?.absentToday ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-400" />
                  <span className="text-slate-400 text-sm">Not Marked</span>
                </div>
                <span className="text-white font-semibold">
                  {stats ? Math.max(0, (stats.totalTeachers || 0) - stats.presentToday - stats.absentToday) : 0}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Documents expiring soon */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold">Documents</h3>
            <Link href="/admin/documents" className="text-xs text-indigo-400 hover:text-indigo-300">View →</Link>
          </div>
          <div className="flex flex-col items-center justify-center py-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-3xl mb-3">
              ⚠️
            </div>
            <p className="text-3xl font-bold text-amber-400">{stats?.documentsExpiringSoon ?? 0}</p>
            <p className="text-slate-400 text-sm mt-1">Expiring in 30 days</p>
          </div>
        </div>
      </div>

      {/* Blocks Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold">Block Overview</h3>
          <Link href="/admin/blocks" className="text-xs text-indigo-400 hover:text-indigo-300">Manage blocks →</Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {(stats?.blockSummary ?? []).map((block) => (
            <Link
              key={block.id}
              href={`/admin/blocks/${block.id}`}
              className="stat-card text-center py-5 cursor-pointer hover:border-indigo-500/40"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg mx-auto mb-2">
                {block.name}
              </div>
              <p className="text-white font-semibold text-sm">Block {block.name}</p>
              <div className="mt-2 space-y-1">
                <p className="text-xs text-slate-500">{block.schoolCount} schools</p>
                <p className="text-xs text-slate-500">{block.teacherCount} teachers</p>
                <p className="text-xs text-slate-500">{block.studentCount} students</p>
              </div>
            </Link>
          ))}
          {(!stats?.blockSummary || stats.blockSummary.length === 0) && (
            <div className="col-span-full text-center py-8 text-slate-500 text-sm">
              No blocks found.{' '}
              <Link href="/admin/blocks/new" className="text-indigo-400 hover:underline">Create first block →</Link>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="stat-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold">Recent Activity</h3>
          <Link href="/admin/audit-logs" className="text-xs text-indigo-400 hover:text-indigo-300">View all →</Link>
        </div>
        <div className="space-y-3">
          {(stats?.recentAuditLogs ?? []).slice(0, 5).map((log) => (
            <div key={log.id} className="flex items-start gap-3 py-2 border-b border-white/5 last:border-0">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center flex-shrink-0 text-xs">
                {log.action === 'CREATE' ? '➕' : log.action === 'UPDATE' ? '✏️' : log.action === 'DELETE' ? '🗑️' : log.action === 'LOGIN' ? '🔑' : '📋'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-slate-300 text-sm truncate">{log.description}</p>
                <p className="text-slate-600 text-xs mt-0.5">
                  {new Date(log.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
              </div>
              <span className="badge badge-purple text-xs flex-shrink-0">{log.action}</span>
            </div>
          ))}
          {(!stats?.recentAuditLogs || stats.recentAuditLogs.length === 0) && (
            <p className="text-slate-500 text-sm text-center py-4">No recent activity</p>
          )}
        </div>
      </div>
    </div>
  )
}
