'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnnouncementBoard } from '@/components/AnnouncementBoard'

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

  const currentDateStr = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-slate-500 text-sm font-semibold">
          <svg className="animate-spin h-5 w-5 text-[#0f2744]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading dashboard metrics...
        </div>
      </div>
    )
  }

  const attendanceRate = stats && (stats.presentToday + stats.absentToday) > 0
    ? Math.round((stats.presentToday / (stats.presentToday + stats.absentToday)) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Top Page Header with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Admin Dashboard</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5 font-medium">
            Welcome back, Administrator — {currentDateStr}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/admin/students/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0f2744] hover:bg-[#163a66] text-white shadow-xs transition-colors"
          >
            <span>+</span>
            <span>Add Student</span>
          </Link>
          <Link
            href="/admin/credentials"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-900 shadow-xs transition-colors"
          >
            <span>🔑</span>
            <span>Manage Credentials</span>
          </Link>
          <Link
            href="/admin/announcements"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
          >
            <span>📢</span>
            <span>Broadcast Notice</span>
          </Link>
        </div>
      </div>

      {/* Diocese Announcements Notice Board */}
      <AnnouncementBoard
        role="ADMIN"
        variant="widget"
      />

      {/* ─────────────────────────────────────────────────────────────
          6 DASHBOARD STAT CARDS WITH ACCENT COLOR TOP BARS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Card 1: Total Students (Blue Top Line) */}
        <Link
          href="/admin/students"
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 hover:shadow-md hover:border-blue-400 transition-all group flex flex-col justify-between relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">
                {stats?.totalStudents ?? 0}
              </p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Total Students</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform">
              🎓
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-100 flex items-center text-xs font-bold text-blue-600 group-hover:translate-x-0.5 transition-transform">
            View all students →
          </div>
        </Link>

        {/* Card 2: Total Staff / Teachers (Green Top Line) */}
        <Link
          href="/admin/teachers"
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 hover:shadow-md hover:border-emerald-400 transition-all group flex flex-col justify-between relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">
                {stats?.totalTeachers ?? 0}
              </p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Total Staff</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform">
              👨‍🏫
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-100 flex items-center text-xs font-bold text-emerald-600 group-hover:translate-x-0.5 transition-transform">
            View all staff →
          </div>
        </Link>

        {/* Card 3: Total Schools (Amber Top Line) */}
        <Link
          href="/admin/schools"
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 hover:shadow-md hover:border-amber-400 transition-all group flex flex-col justify-between relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">
                {stats?.totalSchools ?? 0}
              </p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Total Schools</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform">
              🏫
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-100 flex items-center text-xs font-bold text-amber-600 group-hover:translate-x-0.5 transition-transform">
            View all schools →
          </div>
        </Link>

        {/* Card 4: Administrative Blocks (Rose Top Line) */}
        <Link
          href="/admin/blocks"
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 hover:shadow-md hover:border-rose-400 transition-all group flex flex-col justify-between relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">
                {stats?.totalBlocks ?? 0}
              </p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Total Blocks</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform">
              🗺️
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-100 flex items-center text-xs font-bold text-rose-600 group-hover:translate-x-0.5 transition-transform">
            View all blocks →
          </div>
        </Link>

        {/* Card 5: Present Today (Teal Top Line) */}
        <Link
          href="/admin/attendance"
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 hover:shadow-md hover:border-blue-400 transition-all group flex flex-col justify-between relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">
                {stats?.presentToday ?? 0}
              </p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Present Today</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform">
              ✅
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-100 flex items-center text-xs font-bold text-blue-600 group-hover:translate-x-0.5 transition-transform">
            {stats?.absentToday ?? 0} absent today →
          </div>
        </Link>

        {/* Card 6: Documents & Leadership (Purple Top Line) */}
        <Link
          href="/admin/headmasters"
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 hover:shadow-md hover:border-purple-400 transition-all group flex flex-col justify-between relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-purple-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">
                {stats?.totalSchools ? `${stats.totalSchools} Inst.` : '14'}
              </p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Headmasters</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform">
              👔
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-100 flex items-center text-xs font-bold text-purple-600 group-hover:translate-x-0.5 transition-transform">
            Manage leadership →
          </div>
        </Link>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ATTENDANCE METRICS & LIFETIME DIGITAL VAULT ROW
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's Live Attendance */}
        <div className="card-clean rounded-2xl p-6 lg:col-span-2 shadow-xs border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-slate-900 font-extrabold text-base">Today's Staff Attendance</h3>
              <p className="text-xs text-slate-400 font-medium">Live GPS Geofencing & Verification Rate</p>
            </div>
            <Link href="/admin/attendance" className="text-xs text-blue-700 font-bold hover:underline">
              View district attendance →
            </Link>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
            {/* Circular progress */}
            <div className="relative w-28 h-28 flex-shrink-0">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="36" fill="none" stroke="#f1f5f9" strokeWidth="8" />
                <circle
                  cx="48" cy="48" r="36" fill="none"
                  stroke="#0f2744" strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 36}`}
                  strokeDashoffset={`${2 * Math.PI * 36 * (1 - attendanceRate / 100)}`}
                  style={{ transition: 'stroke-dashoffset 1s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-slate-900 font-black text-xl">{attendanceRate}%</span>
                <span className="text-[10px] text-slate-400 uppercase font-bold">Present</span>
              </div>
            </div>

            <div className="space-y-2.5 flex-1 w-full">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-slate-700 text-xs font-semibold">Present Staff</span>
                </div>
                <span className="text-slate-900 font-extrabold text-xs">{stats?.presentToday ?? 0}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <span className="text-slate-700 text-xs font-semibold">Absent Staff</span>
                </div>
                <span className="text-slate-900 font-extrabold text-xs">{stats?.absentToday ?? 0}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="text-slate-700 text-xs font-semibold">Not Marked Yet</span>
                </div>
                <span className="text-slate-900 font-extrabold text-xs">
                  {stats ? Math.max(0, (stats.totalTeachers || 0) - stats.presentToday - stats.absentToday) : 0}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Digital Records (Lifetime Vault) */}
        <div className="card-clean rounded-2xl p-6 flex flex-col justify-between shadow-xs border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-900 font-extrabold text-base">Digital Vault Records</h3>
            <Link href="/admin/documents" className="text-xs text-blue-700 font-bold hover:underline">
              View Repository →
            </Link>
          </div>
          <div className="flex flex-col items-center justify-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-3xl mb-3 shadow-inner">
              📁
            </div>
            <p className="text-3xl font-black text-slate-900">{stats?.totalDocuments ?? 26}</p>
            <p className="text-slate-500 text-xs font-bold mt-1">✓ Lifetime Valid Documents</p>
          </div>
          <div className="text-center pt-2">
            <span className="text-[11px] text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 font-bold">
              Permanent Retention Active
            </span>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ADMINISTRATIVE BLOCKS QUICK ACCESS
         ───────────────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h3 className="text-slate-900 font-extrabold text-base">Administrative Blocks</h3>
            <p className="text-xs text-slate-500">Overview across Vellore district blocks (A–K)</p>
          </div>
          <Link href="/admin/blocks" className="text-xs text-blue-700 font-bold hover:underline">
            Manage all blocks →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {(stats?.blockSummary ?? []).map((block) => (
            <Link
              key={block.id}
              href={`/admin/blocks/${block.id}`}
              className="card-clean rounded-2xl p-4 text-center hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group bg-white border border-slate-200"
            >
              <div className="w-10 h-10 rounded-xl bg-[#0f2744] text-white flex items-center justify-center font-black text-base mx-auto mb-2 shadow-sm group-hover:scale-105 transition-transform">
                {block.name}
              </div>
              <p className="text-slate-900 font-bold text-xs">Block {block.name}</p>
              <div className="mt-2 space-y-0.5 text-[11px] text-slate-500 font-medium">
                <p>{block.schoolCount} schools</p>
                <p>{block.teacherCount} teachers</p>
                <p>{block.studentCount} students</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          RECENT SYSTEM ACTIVITY AUDIT LOGS
         ───────────────────────────────────────────────────────────── */}
      <div className="card-clean rounded-2xl p-6 shadow-xs border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-900 font-extrabold text-base">Recent System Activity</h3>
          <Link href="/admin/audit-logs" className="text-xs text-blue-700 font-bold hover:underline">
            View full audit trail →
          </Link>
        </div>
        <div className="space-y-3">
          {(stats?.recentAuditLogs ?? []).slice(0, 5).map((log) => (
            <div key={log.id} className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0f2744] border border-blue-100 flex items-center justify-center flex-shrink-0 text-sm font-bold">
                {log.action === 'CREATE' ? '➕' : log.action === 'UPDATE' ? '✏️' : log.action === 'DELETE' ? '🗑️' : log.action === 'LOGIN' ? '🔑' : '📋'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-slate-800 text-xs sm:text-sm font-semibold truncate">{log.description}</p>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  {new Date(log.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
              </div>
              <span className="badge badge-blue text-[10px] font-bold flex-shrink-0">{log.action}</span>
            </div>
          ))}
          {(!stats?.recentAuditLogs || stats.recentAuditLogs.length === 0) && (
            <p className="text-slate-400 text-xs text-center py-4">No recent activity</p>
          )}
        </div>
      </div>
    </div>
  )
}

