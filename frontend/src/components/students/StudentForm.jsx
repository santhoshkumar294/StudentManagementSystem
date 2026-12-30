import { useState } from 'react'
import { Save } from 'lucide-react'
import toast from 'react-hot-toast'
import Input from '../common/Input.jsx'
import Button from '../common/Button.jsx'
import { BRANCHES, GENDERS, YEARS, localToday, validateStudent } from '../../utils/validators.js'
import { calculateGrade } from '../../utils/gradeCalculator.js'
import { errorMessage } from '../../services/api.js'

const EMPTY = {
  roll_number: '', full_name: '', email: '', phone: '', gender: '', date_of_birth: '',
  branch: '', year: '', marks: '', attendance: '', address: '',
}

export default function StudentForm({ student, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(Object.keys(EMPTY).map((k) => [k, String(student?.[k] ?? '')])))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const grade = calculateGrade(values.marks)

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      setErrors((x) => ({ ...x, [name]: undefined }))
    },
  })

  const submit = async (e) => {
    e.preventDefault()
    const found = validateStudent(values)
    setErrors(found)
    if (Object.keys(found).length) { toast.error('Please correct the highlighted fields.'); return }
    setSaving(true)
    try {
      await onSubmit(values)
    } catch (error) {
      setErrors(error.response?.data?.fields ?? {})
      toast.error(errorMessage(error))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card space-y-8">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-semibold text-slate-900">Personal details</legend>
        <Input label="Full name" required maxLength={100} {...bind('full_name')} />
        <Input label="Email" type="email" required {...bind('email')} />
        <Input label="Phone" type="tel" maxLength={20} {...bind('phone')} />
        <Input label="Gender" as="select" {...bind('gender')}>
          <option value="">Not specified</option>
          {GENDERS.map((g) => <option key={g}>{g}</option>)}
        </Input>
        <Input label="Date of birth" type="date" min="1950-01-01" max={localToday()} {...bind('date_of_birth')} />
        <Input label="Address" as="textarea" rows={2} maxLength={300} className="sm:col-span-2" {...bind('address')} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-semibold text-slate-900">Academic details</legend>
        <Input label="Roll number" required maxLength={20} {...bind('roll_number')} />
        <Input label="Branch" as="select" required {...bind('branch')}>
          <option value="">Select branch</option>
          {BRANCHES.map((b) => <option key={b}>{b}</option>)}
        </Input>
        <Input label="Year" as="select" required {...bind('year')}>
          <option value="">Select year</option>
          {YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}
        </Input>
        <Input label="Marks (percentage)" type="number" min="0" max="100" step="0.01" required
          hint={grade ? `Grade ${grade.grade} (${grade.label}), ${grade.points} points` : 'Grade appears as you type'}
          {...bind('marks')} />
        <Input label="Attendance (%)" type="number" min="0" max="100" step="0.01" required {...bind('attendance')} />
      </fieldset>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" icon={Save} loading={saving}>{submitLabel}</Button>
      </div>
    </form>
  )
}
