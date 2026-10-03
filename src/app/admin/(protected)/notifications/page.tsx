'use client'

import { useEffect, useState } from 'react'

interface NotificationItem {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  createdAt: string
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/notifications')
      .then((r) => r.json())
      .then((d) => {
        if (d.notifications) setNotifications(d.notifications)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">System Notifications</h1>
        <p className="text-slate-500 text-sm mt-1">Alerts, district compliance updates, and administrative announcements</p>
      </div>

      <div className="card-clean rounded-2xl p-6 space-y-3">
        {loading ? (
          <div className="text-center py-12 text-slate-400">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <span className="text-3xl block mb-2">🔔</span>
            No new notifications at this time.
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className="p-4 rounded-xl border border-slate-100 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center text-lg">
                {n.type === 'WARNING' ? '⚠️' : n.type === 'ERROR' ? '🚨' : 'ℹ️'}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-slate-800 text-sm">{n.title}</h4>
                  <span className="text-xs text-slate-400 font-mono">
                    {new Date(n.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <p className="text-slate-600 text-sm mt-1">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
