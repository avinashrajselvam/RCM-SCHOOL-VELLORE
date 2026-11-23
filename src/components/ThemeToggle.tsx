'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useTheme, ThemeMode } from '@/context/ThemeContext'

interface ThemeToggleProps {
  className?: string
  showLabel?: boolean
  align?: 'left' | 'right'
}

export function ThemeToggle({ className = '', showLabel = false, align = 'right' }: ThemeToggleProps) {
  const { mode, resolvedTheme, setMode, isNightTime, mounted } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  if (!mounted) {
    // Placeholder to prevent layout shift before hydration
    return (
      <div className={`w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse ${className}`} />
    )
  }

  const options: {
    mode: ThemeMode
    label: string
    sublabel: string
    icon: React.ReactNode
    badge?: string
  }[] = [
    {
      mode: 'auto',
      label: 'Auto (6 PM Schedule)',
      sublabel: isNightTime
        ? 'Currently 🌙 Dark Mode (active until 6:00 AM)'
        : 'Currently ☀️ Light Mode (turns dark at 6:00 PM)',
      icon: (
        <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      badge: 'Auto 6 PM',
    },
    {
      mode: 'light',
      label: 'Light Mode',
      sublabel: 'Standard bright daytime theme',
      icon: (
        <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
    },
    {
      mode: 'dark',
      label: 'Dark Mode',
      sublabel: 'Dimmed, eye-friendly night theme',
      icon: (
        <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      ),
    },
  ]

  return (
    <div className={`relative inline-block text-left ${className}`} ref={menuRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/90 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-slate-700 dark:text-slate-200 shadow-2xs hover:shadow-xs transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        title={`Theme: ${mode.toUpperCase()} (Click to change)`}
        aria-label="Toggle Theme Menu"
      >
        <span className="relative flex items-center justify-center">
          {resolvedTheme === 'dark' ? (
            <svg className="w-4 h-4 text-blue-400 transition-transform duration-200 hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          ) : (
            <svg className="w-4 h-4 text-amber-500 transition-transform duration-200 hover:rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          )}

          {/* Indicator dot for scheduled Auto Mode */}
          {mode === 'auto' && (
            <span
              className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-slate-800"
              title="Auto 6 PM Schedule active"
            />
          )}
        </span>

        {showLabel && (
          <span className="text-xs font-bold tracking-tight capitalize hidden sm:inline-block">
            {mode === 'auto' ? 'Auto (6 PM)' : mode}
          </span>
        )}

        <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={`
            absolute mt-2 w-72 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100
            ${align === 'right' ? 'right-0' : 'left-0'}
          `}
          role="menu"
        >
          {/* Header Info */}
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/80 mb-1">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Theme Preference</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {isNightTime ? '🌙 Evening/Night Time' : '☀️ Day Time'}
              </p>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              Auto mode switches to Dark at 6:00 PM and Light at 6:00 AM.
            </p>
          </div>

          {/* Options */}
          <div className="space-y-1">
            {options.map((opt) => {
              const isSelected = mode === opt.mode
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => {
                    setMode(opt.mode)
                    setIsOpen(false)
                  }}
                  className={`
                    w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors
                    ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 ring-1 ring-blue-500/30'
                        : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }
                  `}
                >
                  <div className={`mt-0.5 p-1.5 rounded-lg ${isSelected ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-slate-100 dark:bg-slate-800'}`}>
                    {opt.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold leading-tight">{opt.label}</p>
                      {isSelected && (
                        <svg className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      {opt.sublabel}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Footer Automation Status */}
          <div className="mt-1.5 pt-2 px-2.5 pb-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-medium">
            <span>Automation Schedule</span>
            <span className="font-bold text-slate-600 dark:text-slate-300">6:00 PM – 6:00 AM</span>
          </div>
        </div>
      )}
    </div>
  )
}
