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
  totalDocuments?: number
  recentAuditLogs: Array<{ id: string; action: string; description: string; createdAt: string }>
  blockSummary: Array<{ id: string; name: string; schoolCount: number; teacherCount: number; studentCount: number }>
}

const statCards = [
  { key: 'totalBlocks', label: 'Total Blocks', icon: '🗺️', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', href: '/admin/blocks' },
  { key: 'totalSchools', label: 'Total Schools', icon: '🏫', color: 'bg-teal-50 text-teal-700 border-teal-200', href: '/admin/schools' },
  { key: 'totalTeachers', label: 'Total Teachers', icon: '👨‍🏫', color: 'bg-violet-50 text-violet-700 border-violet-200', href: '/admin/teachers' },
  { key: 'totalStudents', label: 'Total Students', icon: '🎓', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', href: '/admin/students' },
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
        <div className="flex items-center gap-3 text-slate-500">
          <svg className="animate-spin h-5 w-5 text-teal-700" fill="none" viewBox="0 0 24 24">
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
        <h1 className="text-2xl font-bold text-slate-800">Dashboard Overview</h1>
        <p className="text-slate-500 text-sm mt-1">Welcome back! Here's what's happening across RCM Schools Vellore.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link key={card.key} href={card.href} className="card-clean rounded-2xl p-5 hover:border-teal-400 group cursor-pointer transition-all">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium">{card.label}</p>
                <p className="text-3xl font-bold text-slate-800 mt-2">
                  {stats ? (stats as any)[card.key] : '0'}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-xl border flex items-center justify-center text-2xl ${card.color}`}>
                {card.icon}
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1 text-xs text-teal-700 font-semibold group-hover:translate-x-0.5 transition-transform">
              View all →
            </div>
          </Link>
        ))}
      </div>

      {/* Attendance + Expiry row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's Attendance */}
        <div className="card-clean rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-slate-800 font-bold text-base">Today's Attendance</h3>
              <p className="text-xs text-slate-400">Live GPS tracking metrics</p>
            </div>
            <Link href="/admin/attendance" className="text-xs text-teal-700 font-semibold hover:underline">
              View details →
            </Link>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
            {/* Circular progress */}
            <div className="relative w-28 h-28 flex-shrink-0">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="36" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                <circle
                  cx="48" cy="48" r="36" fill="none"
                  stroke="#0f766e" strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 36}`}
                  strokeDashoffset={`${2 * Math.PI * 36 * (1 - attendanceRate / 100)}`}
                  style={{ transition: 'stroke-dashoffset 1s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-slate-800 font-bold text-xl">{attendanceRate}%</span>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Present</span>
              </div>
            </div>

            <div className="space-y-3 flex-1 w-full">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-slate-700 text-sm font-medium">Present Staff</span>
                </div>
                <span className="text-slate-900 font-bold">{stats?.presentToday ?? 0}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <span className="text-slate-700 text-sm font-medium">Absent Staff</span>
                </div>
                <span className="text-slate-900 font-bold">{stats?.absentToday ?? 0}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="text-slate-700 text-sm font-medium">Not Marked Yet</span>
                </div>
                <span className="text-slate-900 font-bold">
                  {stats ? Math.max(0, (stats.totalTeachers || 0) - stats.presentToday - stats.absentToday) : 0}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Digital Records (Lifetime Vault) */}
        <div className="card-clean rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-800 font-bold text-base">Digital Vault Records</h3>
            <Link href="/admin/documents" className="text-xs text-teal-700 font-semibold hover:underline">
              View Repository →
            </Link>
          </div>
          <div className="flex flex-col items-center justify-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-2xl mb-3">
              📁
            </div>
            <p className="text-3xl font-bold text-teal-800">{stats?.totalDocuments ?? 26}</p>
            <p className="text-slate-500 text-xs font-semibold mt-1">✓ Lifetime Valid Documents</p>
          </div>
          <div className="text-center pt-2">
            <span className="text-[11px] text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 font-semibold">
              Permanent Retention Active
            </span>
          </div>
        </div>
      </div>

      {/* Blocks Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-slate-800 font-bold text-base">Block Overview</h3>
            <p className="text-xs text-slate-500">Distribution across 11 administrative blocks</p>
          </div>
          <Link href="/admin/blocks" className="text-xs text-teal-700 font-semibold hover:underline">
            Manage blocks →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {(stats?.blockSummary ?? []).map((block) => (
            <Link
              key={block.id}
              href={`/admin/blocks/${block.id}`}
              className="card-clean rounded-xl p-4 text-center hover:border-teal-400 transition-all cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold text-base mx-auto mb-2 shadow-sm group-hover:scale-105 transition-transform">
                {block.name}
              </div>
              <p className="text-slate-800 font-bold text-sm">Block {block.name}</p>
              <div className="mt-2 space-y-1">
                <p className="text-xs text-slate-500">{block.schoolCount} schools</p>
                <p className="text-xs text-slate-500">{block.teacherCount} teachers</p>
                <p className="text-xs text-slate-500">{block.studentCount} students</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card-clean rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-800 font-bold text-base">Recent System Activity</h3>
          <Link href="/admin/audit-logs" className="text-xs text-teal-700 font-semibold hover:underline">
            View all logs →
          </Link>
        </div>
        <div className="space-y-3">
          {(stats?.recentAuditLogs ?? []).slice(0, 5).map((log) => (
            <div key={log.id} className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center flex-shrink-0 text-sm">
                {log.action === 'CREATE' ? '➕' : log.action === 'UPDATE' ? '✏️' : log.action === 'DELETE' ? '🗑️' : log.action === 'LOGIN' ? '🔑' : '📋'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-slate-800 text-sm font-medium truncate">{log.description}</p>
                <p className="text-slate-400 text-xs mt-0.5">
                  {new Date(log.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
              </div>
              <span className="badge badge-purple text-xs flex-shrink-0">{log.action}</span>
            </div>
          ))}
          {(!stats?.recentAuditLogs || stats.recentAuditLogs.length === 0) && (
            <p className="text-slate-400 text-sm text-center py-4">No recent activity</p>
          )}
        </div>
      </div>
    </div>
  )
}
