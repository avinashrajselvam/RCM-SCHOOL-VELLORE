'use client'

import { useEffect, useState } from 'react'

interface AuditLogItem {
  id: string
  action: string
  resourceType: string
  resourceId: string | null
  description: string
  createdAt: string
  userEmail: string
  userRole: string
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchLogs = (p = 1) => {
    setLoading(true)
    fetch(`/api/admin/audit-logs?page=${p}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.logs) setLogs(d.logs)
        if (d.totalPages) setTotalPages(d.totalPages)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchLogs(page)
  }, [page])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Security & Audit Logs</h1>
        <p className="text-slate-500 text-sm mt-1">Immutable trail of all administrative actions, logins, and updates</p>
      </div>

      <div className="card-clean rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Resource</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400">Loading audit trail...</td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400">No audit logs found.</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="text-xs text-slate-500 font-mono whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <p className="text-slate-800 font-medium text-xs">{log.userEmail}</p>
                      <span className="text-[10px] text-slate-400">{log.userRole}</span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          log.action === 'CREATE'
                            ? 'badge-green'
                            : log.action === 'UPDATE'
                            ? 'badge-blue'
                            : log.action === 'DELETE'
                            ? 'badge-red'
                            : 'badge-purple'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="text-slate-600 text-xs font-mono">{log.resourceType}</td>
                    <td className="text-slate-800 text-sm">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50/50">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
