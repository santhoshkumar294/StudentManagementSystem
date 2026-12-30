import { calculateGrade } from '../../utils/gradeCalculator.js'

const day = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

function Meter({ label, value }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span>{label}</span><strong>{value}%</strong></div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export default function StudentDetails({ student: s }) {
  const grade = calculateGrade(s.marks)
  const rows = [
    ['Email', s.email], ['Phone', s.phone], ['Gender', s.gender], ['Date of birth', day(s.date_of_birth)],
    ['Address', s.address], ['Added on', day(s.created_at)], ['Last updated', day(s.updated_at)],
  ]
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="card text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-700">
          {s.full_name[0].toUpperCase()}
        </span>
        <h2 className="mt-3 text-lg font-bold text-slate-900">{s.full_name}</h2>
        <p className="text-sm text-slate-500">{s.roll_number} · {s.branch} · Year {s.year}</p>
        <p className={`badge mt-4 !text-sm ${grade.style}`}>Grade {grade.grade} · {grade.label}</p>
        <p className="mt-2 text-sm text-slate-500">{grade.points} grade points</p>
        <div className="mt-6 space-y-4 text-left">
          <Meter label="Marks" value={Number(s.marks)} />
          <Meter label="Attendance" value={Number(s.attendance)} />
        </div>
      </section>
      <section className="card lg:col-span-2">
        <h2 className="mb-3 font-semibold text-slate-900">Details</h2>
        <dl className="divide-y divide-slate-100">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-3">
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="break-words text-sm font-medium sm:col-span-2">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
