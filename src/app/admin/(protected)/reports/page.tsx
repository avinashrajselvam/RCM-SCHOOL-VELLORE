'use client'

import { useEffect, useState } from 'react'

interface ReportsData {
  totals: {
    blocks: number
    schools: number
    teachers: number
    students: number
    attendances: number
    documents: number
  }
  summary: Array<{
    blockName: string
    schools: number
    teachers: number
    students: number
  }>
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/reports')
      .then((r) => r.json())
      .then((d) => {
        setData(d)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading reports and analytics...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Reports & Analytics</h1>
        <p className="text-slate-500 text-sm mt-1">District-wide metrics and consolidated educational figures</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Blocks', val: data?.totals.blocks, icon: '🗺️' },
          { label: 'Schools', val: data?.totals.schools, icon: '🏫' },
          { label: 'Teachers', val: data?.totals.teachers, icon: '👨‍🏫' },
          { label: 'Students', val: data?.totals.students, icon: '🎓' },
          { label: 'Attendance Records', val: data?.totals.attendances, icon: '📍' },
          { label: 'Digital Files', val: data?.totals.documents, icon: '📁' },
        ].map((c) => (
          <div key={c.label} className="stat-card rounded-xl !p-4 text-center">
            <span className="text-2xl">{c.icon}</span>
            <p className="text-2xl font-bold text-slate-800 mt-2">{c.val ?? 0}</p>
            <p className="text-xs text-slate-500 font-medium uppercase mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Breakdown Table */}
      <div className="card-clean rounded-2xl overflow-hidden p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-800">Block-wise Consolidated Summary</h2>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Block Name</th>
                <th>Total Schools</th>
                <th>Total Teachers</th>
                <th>Total Students</th>
                <th>Teacher : Student Ratio</th>
              </tr>
            </thead>
            <tbody>
              {(data?.summary || []).map((row) => (
                <tr key={row.blockName}>
                  <td className="font-semibold text-slate-800">{row.blockName}</td>
                  <td>{row.schools}</td>
                  <td>{row.teachers}</td>
                  <td>{row.students}</td>
                  <td>
                    {row.teachers > 0 ? `1 : ${Math.round(row.students / row.teachers)}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
