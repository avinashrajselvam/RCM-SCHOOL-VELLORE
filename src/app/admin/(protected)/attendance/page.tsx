export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Attendance</h1>
        <p className="text-slate-500 text-sm mt-1">GPS-based teacher attendance tracking</p>
      </div>
      <div className="stat-card rounded-xl p-12 text-center">
        <div className="text-5xl mb-4">📍</div>
        <h2 className="text-xl font-semibold text-slate-700 mb-2">Attendance Module</h2>
        <p className="text-slate-500 text-sm">Connect your database to start tracking GPS-based attendance.</p>
      </div>
    </div>
  )
}
