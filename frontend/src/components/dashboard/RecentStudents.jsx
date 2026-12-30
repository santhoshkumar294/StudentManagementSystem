import { Link } from 'react-router-dom'
import { gradeInfo } from '../../utils/gradeCalculator.js'

export default function RecentStudents({ title, students }) {
  return (
    <section className="card">
      <h2 className="mb-2 font-semibold text-slate-900">{title}</h2>
      {students.length === 0 && <p className="py-6 text-sm text-slate-400">No students yet</p>}
      <ul className="divide-y divide-slate-100">
        {students.map((s) => (
          <li key={s.id}>
            <Link to={`/students/${s.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-indigo-600">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{s.full_name}</span>
                <span className="text-xs text-slate-500">{s.roll_number} · {s.branch} · Year {s.year}</span>
              </span>
              <span className="flex items-center gap-2 text-sm">
                {Number(s.marks)}
                <span className={`badge ${gradeInfo(s.grade)?.style}`}>{s.grade}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
