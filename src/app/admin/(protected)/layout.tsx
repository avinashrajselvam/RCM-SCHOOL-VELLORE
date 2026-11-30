'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ThemeToggle } from '@/components/ThemeToggle'

const navItems = [
  {
    group: 'Overview',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
      { href: '/admin/announcements', label: 'Announcements', icon: '📢' },
    ],
  },
  {
    group: 'Management',
    items: [
      { href: '/admin/blocks', label: 'Blocks', icon: '🗺️' },
      { href: '/admin/schools', label: 'Schools', icon: '🏫' },
      { href: '/admin/correspondents', label: 'Correspondents', icon: '✝️' },
      { href: '/admin/headmasters', label: 'Headmasters', icon: '👔' },
      { href: '/admin/teachers', label: 'Teachers', icon: '👨‍🏫' },
      { href: '/admin/students', label: 'Students', icon: '🎓' },
      { href: '/admin/credentials', label: 'Login Credentials', icon: '🔑' },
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
      { href: '/admin/settings', label: 'Settings & Backup', icon: '⚙️' },
    ],
  },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  // sidebarOpen: desktop expansion state (true = full width, false = icon mini mode)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  // mobileOpen: mobile slide-over drawer visibility
  const [mobileOpen, setMobileOpen] = useState(false)

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const currentPage = navItems.flatMap((g) => g.items).find(
    (i) => pathname === i.href || (i.href !== '/admin/dashboard' && pathname.startsWith(i.href + '/'))
  )

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans">
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar (Responsive: sliding drawer on mobile, collapsible on desktop) */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 ease-in-out bg-[#0f2744] text-white border-r border-[#1a3a60]
          ${mobileOpen ? 'translate-x-0 w-64 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
          ${sidebarOpen ? 'lg:w-64' : 'lg:w-20'}
        `}
        style={{ boxShadow: '4px 0 20px rgba(11,27,48,0.25)' }}
      >
        {/* Logo & School Header */}
        <div className="flex flex-col p-4 border-b border-white/10 bg-[#0c2038]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 rounded-full bg-white p-0.5 ring-2 ring-white/20 flex items-center justify-center flex-shrink-0 shadow-md overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="RCM Schools Logo"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              {(sidebarOpen || mobileOpen) && (
                <div className="overflow-hidden transition-all duration-200">
                  <p className="text-white font-extrabold text-sm tracking-tight leading-tight uppercase">RCM SCHOOLS</p>
                  <p className="text-blue-300 text-[10px] font-semibold tracking-wide uppercase">Vellore Diocese</p>
                </div>
              )}
            </div>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <svg className={`w-4 h-4 transform transition-transform duration-200 ${!sidebarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>

            {/* Mobile Close Button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Administrator Profile Pill */}
          {(sidebarOpen || mobileOpen) ? (
            <div className="mt-3.5 flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10 shadow-inner">
              <div className="w-9 h-9 rounded-full bg-amber-400 p-0.5 ring-2 ring-amber-400/60 shadow-sm flex-shrink-0 overflow-hidden flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/manager.png"
                  alt="Administrator"
                  className="w-full h-full rounded-full object-cover scale-105"
                />
              </div>
              <div className="overflow-hidden">
                <p className="text-white font-bold text-xs truncate">Administrator</p>
                <p className="text-amber-400 text-[9.5px] font-extrabold uppercase tracking-wider">SUPER ADMIN</p>
              </div>
            </div>
          ) : (
            <div className="mt-3.5 flex justify-center">
              <div
                className="w-8 h-8 rounded-full bg-amber-400 p-0.5 ring-2 ring-amber-400/60 shadow-sm flex-shrink-0 overflow-hidden flex items-center justify-center"
                title="Administrator (SUPER ADMIN)"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/manager.png"
                  alt="Administrator"
                  className="w-full h-full rounded-full object-cover scale-105"
                />
              </div>
            </div>
          )}
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-3.5 custom-scrollbar">
          {navItems.map((group) => (
            <div key={group.group} className="space-y-1">
              {(sidebarOpen || mobileOpen) && (
                <p className="text-[10px] font-extrabold text-blue-300/60 uppercase tracking-wider px-3 mb-1">
                  {group.group}
                </p>
              )}
              {group.items.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/admin/dashboard' && pathname.startsWith(item.href + '/'))
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`
                      flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150
                      ${isActive 
                        ? 'bg-amber-400 text-slate-900 shadow-md font-extrabold scale-[1.01]' 
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'}
                      ${!sidebarOpen && !mobileOpen ? 'justify-center px-0' : ''}
                    `}
                    title={!sidebarOpen && !mobileOpen ? item.label : undefined}
                  >
                    <span className="text-base flex-shrink-0">{item.icon}</span>
                    {(sidebarOpen || mobileOpen) && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {/* User Sign Out Section */}
        <div className="p-3 border-t border-white/10 bg-[#0c2038]">
          <button
            onClick={handleLogout}
            className={`
              w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-300 hover:text-white hover:bg-red-500/20 transition-colors
              ${!sidebarOpen && !mobileOpen ? 'justify-center px-0' : ''}
            `}
            title="Sign Out"
          >
            <svg className="w-4 h-4 flex-shrink-0 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {(sidebarOpen || mobileOpen) && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0 bg-slate-50 dark:bg-[#070d1a] transition-colors">
        {/* Top Header Bar */}
        <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1628] shadow-2xs z-30 transition-colors">
          <div className="flex items-center gap-3">
            {/* Sidebar Toggle Hamburger (Mobile + Desktop quick toggle) */}
            <button
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setMobileOpen(!mobileOpen)
                } else {
                  setSidebarOpen(!sidebarOpen)
                }
              }}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              aria-label="Toggle Sidebar"
              title="Toggle sidebar menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="text-slate-400 dark:text-slate-500 font-medium">Admin</span>
              {currentPage && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">/</span>
                  <span className="text-blue-700 dark:text-blue-300 font-bold bg-blue-50 dark:bg-blue-950/60 border border-transparent dark:border-blue-900/40 px-2.5 py-0.5 rounded-md">{currentPage.label}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Toggle (Light / Dark / Auto 6 PM) */}
            <ThemeToggle showLabel={true} />

            <Link
              href="/admin/notifications"
              className="relative p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              title="Notifications"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white dark:ring-slate-900"></span>
            </Link>

            <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-amber-400 p-0.5 ring-2 ring-amber-400/40 shadow-xs flex-shrink-0 overflow-hidden flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/manager.png"
                  alt="Administrator"
                  className="w-full h-full rounded-full object-cover scale-105"
                />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-slate-800 dark:text-slate-200 text-xs font-bold leading-tight">Admin</p>
                <p className="text-slate-400 dark:text-slate-500 text-[10px]">Super Administrator</p>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 bg-slate-50/80 dark:bg-[#070d1a] custom-scrollbar transition-colors flex flex-col justify-between">
          <div className="w-full max-w-7xl 2xl:max-w-[1600px] mx-auto space-y-6">
            {children}
          </div>
          <div className="text-right pt-6 pb-1 select-none pointer-events-none">
            <span className="text-[8.5px] text-slate-400/20 dark:text-slate-500/20 font-medium tracking-wider">
              developed by trivin
            </span>
          </div>
        </div>
      </main>
    </div>
  )
}
