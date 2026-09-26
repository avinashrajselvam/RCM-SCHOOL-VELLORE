'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'

const navItems = [
  {
    group: 'Overview',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
    ],
  },
  {
    group: 'Management',
    items: [
      { href: '/admin/blocks', label: 'Blocks', icon: '🗺️' },
      { href: '/admin/schools', label: 'Schools', icon: '🏫' },
      { href: '/admin/teachers', label: 'Teachers', icon: '👨‍🏫' },
      { href: '/admin/students', label: 'Students', icon: '🎓' },
      { href: '/admin/headmasters', label: 'Headmasters', icon: '👔' },
    ],
  },
  {
    group: 'Monitoring',
    items: [
      { href: '/admin/attendance', label: 'Attendance', icon: '📍' },
      { href: '/admin/documents', label: 'Documents', icon: '📁' },
      { href: '/admin/reports', label: 'Reports', icon: '📈' },
    ],
  },
  {
    group: 'System',
    items: [
      { href: '/admin/notifications', label: 'Notifications', icon: '🔔' },
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: '🔍' },
      { href: '/admin/settings', label: 'Settings', icon: '⚙️' },
    ],
  },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const currentPage = navItems.flatMap(g => g.items).find(
    i => pathname === i.href || pathname.startsWith(i.href + '/')
  )

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-60' : 'w-16'} flex-shrink-0 flex flex-col transition-all duration-300 bg-white border-r border-slate-200`}
        style={{ boxShadow: '2px 0 4px rgba(0,0,0,0.04)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-4 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zM12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <p className="text-slate-800 font-semibold text-sm leading-tight">RCM Schools</p>
              <p className="text-teal-600 text-xs font-medium">Admin Panel</p>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto text-slate-400 hover:text-slate-600 transition-colors p-1 rounded"
          >
            {sidebarOpen ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            )}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {navItems.map((group) => (
            <div key={group.group}>
              {sidebarOpen && (
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-1">
                  {group.group}
                </p>
              )}
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`sidebar-item ${pathname === item.href || pathname.startsWith(item.href + '/') ? 'active' : ''}`}
                  title={!sidebarOpen ? item.label : ''}
                >
                  <span className="text-base flex-shrink-0">{item.icon}</span>
                  {sidebarOpen && <span>{item.label}</span>}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        {/* User + Logout */}
        <div className="p-3 border-t border-slate-100 space-y-1">
          {sidebarOpen && (
            <div className="flex items-center gap-2 px-3 py-2 mb-1">
              <div className="w-7 h-7 rounded-full bg-teal-100 border border-teal-200 flex items-center justify-center">
                <span className="text-teal-700 text-xs font-bold">A</span>
              </div>
              <div className="overflow-hidden">
                <p className="text-slate-700 text-sm font-medium truncate">Administrator</p>
                <p className="text-slate-400 text-xs truncate">admin@rcmschools.in</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="sidebar-item w-full text-red-500 hover:bg-red-50 hover:text-red-600"
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-sm">Admin</span>
            {currentPage && (
              <>
                <span className="text-slate-300">/</span>
                <span className="text-slate-700 text-sm font-medium">{currentPage.label}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/admin/notifications" className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </Link>
            <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-teal-100 border border-teal-200 flex items-center justify-center">
                <span className="text-teal-700 text-xs font-bold">A</span>
              </div>
              <span className="text-slate-700 text-sm font-medium">Admin</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {children}
        </div>
      </main>
    </div>
  )
}
