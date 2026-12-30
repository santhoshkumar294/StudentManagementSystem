import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function PerformanceChart({ title, data, showAttendance }) {
  return (
    <section className="card">
      <h2 className="mb-4 font-semibold text-slate-900">{title}</h2>
      {data.length === 0 ? (
        <p className="grid h-64 place-items-center text-sm text-slate-400">No data yet</p>
      ) : (
        <ResponsiveContainer width="100%" height={256}>
          <BarChart data={data} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="branch" tickLine={false} fontSize={12} />
            <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} />
            <Tooltip />
            {showAttendance && <Legend />}
            <Bar dataKey="average_marks" name="Average marks" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={36} />
            {showAttendance && (
              <Bar dataKey="average_attendance" name="Average attendance %" fill="#14b8a6" radius={[6, 6, 0, 0]} maxBarSize={36} />
            )}
          </BarChart>
        </ResponsiveContainer>
      )}
    </section>
  )
}
