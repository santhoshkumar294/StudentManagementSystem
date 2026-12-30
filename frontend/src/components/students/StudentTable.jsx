import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, Eye, Pencil, Trash2 } from 'lucide-react'
import { gradeInfo } from '../../utils/gradeCalculator.js'

const columns = [
  ['roll_number', 'Roll no.'], ['full_name', 'Student'], [null, 'Branch'],
  ['year', 'Year'], ['marks', 'Marks'], [null, 'Grade'], ['attendance', 'Attendance'],
]

function Actions({ student, onDelete }) {
  const base = 'rounded-lg p-2 text-slate-500 hover:bg-slate-100'
  return (
    <div className="flex justify-end gap-1">
      <Link to={`/students/${student.id}`} aria-label={`View ${student.full_name}`} title="View" className={`${base} hover:text-indigo-600`}><Eye size={16} /></Link>
      <Link to={`/students/${student.id}/edit`} aria-label={`Edit ${student.full_name}`} title="Edit" className={`${base} hover:text-indigo-600`}><Pencil size={16} /></Link>
      <button onClick={() => onDelete(student)} aria-label={`Delete ${student.full_name}`} title="Delete" className={`${base} hover:text-rose-600`}><Trash2 size={16} /></button>
    </div>
  )
}

const Grade = ({ grade }) => <span className={`badge ${gradeInfo(grade)?.style}`}>{grade}</span>

export default function StudentTable({ students, sort, order, onSort, onDelete }) {
  const Arrow = order === 'asc' ? ArrowUp : ArrowDown
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {columns.map(([key, label]) => (
                <th key={label} className="px-3 py-3" aria-sort={sort === key ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {key ? (
                    <button onClick={() => onSort(key)} className="inline-flex items-center gap-1 font-semibold uppercase">
                      {label}{sort === key && <Arrow size={12} />}
                    </button>
                  ) : label}
                </th>
              ))}
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-3 py-3 font-medium">{s.roll_number}</td>
                <td className="px-3 py-3">
                  <p className="font-semibold text-slate-900">{s.full_name}</p>
                  <p className="text-xs text-slate-500">{s.email}</p>
                </td>
                <td className="px-3 py-3">{s.branch}</td>
                <td className="px-3 py-3">{s.year}</td>
                <td className="px-3 py-3">{Number(s.marks)}</td>
                <td className="px-3 py-3"><Grade grade={s.grade} /></td>
                <td className="px-3 py-3">{Number(s.attendance)}%</td>
                <td className="px-3 py-3"><Actions student={s} onDelete={onDelete} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {students.map((s) => (
          <li key={s.id} className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{s.full_name}</p>
                <p className="text-xs text-slate-500">{s.roll_number} · {s.branch} · Year {s.year}</p>
              </div>
              <Grade grade={s.grade} />
            </div>
            <div className="mt-2 flex items-center justify-between text-sm text-slate-600">
              <span>Marks {Number(s.marks)} · Att. {Number(s.attendance)}%</span>
              <Actions student={s} onDelete={onDelete} />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
