'use client'

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react'

export type ThemeMode = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

interface ThemeContextType {
  mode: ThemeMode
  resolvedTheme: ResolvedTheme
  setMode: (mode: ThemeMode) => void
  toggleTheme: () => void
  isNightTime: boolean
  nextScheduleInfo: string
  mounted: boolean
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

const STORAGE_KEY = 'rcm_theme_mode'

/**
 * Checks if current local time is night time (6:00 PM - 5:59 AM)
 * 18:00 to 05:59 = Dark Mode
 * 06:00 to 17:59 = Light Mode
 */
export function checkIsNightTime(date: Date = new Date()): boolean {
  const hour = date.getHours()
  return hour >= 18 || hour < 6
}

function getNextScheduleNotice(isNight: boolean, date: Date = new Date()): string {
  if (isNight) {
    return 'Night schedule active (Dark Mode until 6:00 AM)'
  }
  return 'Day schedule active (Auto dark turns ON at 6:00 PM)'
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('auto')
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('light')
  const [isNight, setIsNight] = useState<boolean>(false)
  const [mounted, setMounted] = useState<boolean>(false)

  // Apply theme to document element
  const applyTheme = useCallback((theme: ResolvedTheme) => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
      root.style.colorScheme = 'dark'
    } else {
      root.classList.remove('dark')
      root.style.colorScheme = 'light'
    }
  }, [])

  // Resolve active theme based on current mode & local clock
  const resolveTheme = useCallback((currentMode: ThemeMode, currentIsNight: boolean): ResolvedTheme => {
    if (currentMode === 'dark') return 'dark'
    if (currentMode === 'light') return 'light'
    // 'auto' mode: switches automatically at 6:00 PM (18:00) until 6:00 AM
    return currentIsNight ? 'dark' : 'light'
  }, [])

  // Initialize theme on client mount
  useEffect(() => {
    let savedMode: ThemeMode = 'auto'
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored === 'light' || stored === 'dark' || stored === 'auto') {
        savedMode = stored
      }
    } catch {
      // Ignore localStorage access restrictions
    }

    const night = checkIsNightTime()
    const active = resolveTheme(savedMode, night)

    setModeState(savedMode)
    setIsNight(night)
    setResolvedTheme(active)
    applyTheme(active)
    setMounted(true)
  }, [applyTheme, resolveTheme])

  // Real-time automation clock: monitors for 6:00 PM and 6:00 AM transitions
  useEffect(() => {
    if (!mounted) return

    const checkSchedule = () => {
      const currentNight = checkIsNightTime()
      setIsNight(currentNight)

      setModeState((currentMode) => {
        const targetTheme = resolveTheme(currentMode, currentNight)
        setResolvedTheme(targetTheme)
        applyTheme(targetTheme)
        return currentMode
      })
    }

    // Check every 10 seconds for precise time transitions
    const interval = setInterval(checkSchedule, 10000)

    // Handle cross-tab storage changes
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        const newMode = (e.newValue === 'light' || e.newValue === 'dark' || e.newValue === 'auto') 
          ? e.newValue 
          : 'auto'
        setModeState(newMode)
        const night = checkIsNightTime()
        const target = resolveTheme(newMode, night)
        setResolvedTheme(target)
        applyTheme(target)
      }
    }

    window.addEventListener('storage', handleStorage)

    return () => {
      clearInterval(interval)
      window.removeEventListener('storage', handleStorage)
    }
  }, [mounted, applyTheme, resolveTheme])

  // User manually switches mode
  const setMode = useCallback((newMode: ThemeMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, newMode)
    } catch {
      // Ignore localStorage write error
    }
    setModeState(newMode)
    const night = checkIsNightTime()
    setIsNight(night)
    const target = resolveTheme(newMode, night)
    setResolvedTheme(target)
    applyTheme(target)
  }, [applyTheme, resolveTheme])

  const toggleTheme = useCallback(() => {
    // Cycles: Auto (Scheduled) -> Light -> Dark -> Auto
    setModeState((prev) => {
      let next: ThemeMode = 'auto'
      if (prev === 'auto') next = 'light'
      else if (prev === 'light') next = 'dark'
      else next = 'auto'

      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // Ignore
      }

      const night = checkIsNightTime()
      setIsNight(night)
      const target = resolveTheme(next, night)
      setResolvedTheme(target)
      applyTheme(target)
      return next
    })
  }, [applyTheme, resolveTheme])

  const nextScheduleInfo = useMemo(() => {
    return getNextScheduleNotice(isNight)
  }, [isNight])

  const contextValue = useMemo(() => ({
    mode,
    resolvedTheme,
    setMode,
    toggleTheme,
    isNightTime: isNight,
    nextScheduleInfo,
    mounted,
  }), [mode, resolvedTheme, setMode, toggleTheme, isNight, nextScheduleInfo, mounted])

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
