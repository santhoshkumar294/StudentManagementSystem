// Used for both "Add student" and "Edit student".
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import PageHeader from '../components/layout/PageHeader.jsx'
import Loader from '../components/common/Loader.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import Button from '../components/common/Button.jsx'
import StudentForm from '../components/students/StudentForm.jsx'
import { useStudents } from '../hooks/useStudents.js'
import { studentService } from '../services/studentService.js'

export default function AddStudent() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, loading, error } = useStudents(
    (signal) => (id ? studentService.get(id, signal) : Promise.resolve(null)),
    id ?? 'new',
  )

  const save = async (values) => {
    const saved = id ? await studentService.update(id, values) : await studentService.create(values)
    toast.success(id ? 'Changes saved' : 'Student added')
    navigate(`/students/${saved.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={id ? 'Edit student' : 'Add student'} subtitle="Fields marked * are required" />
      {loading && <Loader />}
      {error && <EmptyState error title="Could not load this student" message={error} action={<Button to="/students">Back to students</Button>} />}
      {!loading && !error && (
        <StudentForm key={id ?? 'new'} student={data} submitLabel={id ? 'Save changes' : 'Add student'}
          onSubmit={save} onCancel={() => navigate(id ? `/students/${id}` : '/students')} />
      )}
    </div>
  )
}
