import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

/** Counts of students: a bar chart, or an area chart when type="area". */
export default function StudentChart({ title, data, xKey, type = 'bar' }) {
  const Chart = type === 'area' ? AreaChart : BarChart
  return (
    <section className="card">
      <h2 className="mb-4 font-semibold text-slate-900">{title}</h2>
      {data.length === 0 ? (
        <p className="grid h-64 place-items-center text-sm text-slate-400">No data yet</p>
      ) : (
        <ResponsiveContainer width="100%" height={256}>
          <Chart data={data} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey={xKey} tickLine={false} fontSize={12} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
            <Tooltip />
            {type === 'area'
              ? <Area dataKey="count" name="Students" stroke="#4f46e5" fill="#c7d2fe" />
              : <Bar dataKey="count" name="Students" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={48} />}
          </Chart>
        </ResponsiveContainer>
      )}
    </section>
  )
}
