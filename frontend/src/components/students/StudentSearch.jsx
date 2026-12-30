import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { BRANCHES, YEARS } from '../../utils/validators.js'

export default function StudentSearch({ search, branch, year, onChange }) {
  const [term, setTerm] = useState(search)

  useEffect(() => setTerm(search), [search])
  useEffect(() => { // wait until typing pauses before asking the server
    if (term === search) return
    const timer = setTimeout(() => onChange({ search: term }), 400)
    return () => clearTimeout(timer)
  }, [term, search, onChange])

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={term} onChange={(e) => setTerm(e.target.value)} maxLength={60}
          aria-label="Search students" placeholder="Search name, roll number or email" className="field !pl-9" />
      </div>
      <select value={branch} onChange={(e) => onChange({ branch: e.target.value })} aria-label="Filter by branch" className="field sm:!w-40">
        <option value="">All branches</option>
        {BRANCHES.map((b) => <option key={b}>{b}</option>)}
      </select>
      <select value={year} onChange={(e) => onChange({ year: e.target.value })} aria-label="Filter by year" className="field sm:!w-36">
        <option value="">All years</option>
        {YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}
      </select>
      {(search || branch || year) && (
        <button type="button" onClick={() => { setTerm(''); onChange({ search: '', branch: '', year: '' }) }}
          className="inline-flex items-center justify-center gap-1 text-sm font-medium text-indigo-600">
          <X size={14} /> Clear
        </button>
      )}
    </div>
  )
}
