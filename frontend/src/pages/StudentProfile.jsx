import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader.jsx'
import Button from '../components/common/Button.jsx'
import Loader from '../components/common/Loader.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StudentDetails from '../components/students/StudentDetails.jsx'
import DeleteModal from '../components/students/DeleteModal.jsx'
import { useStudents } from '../hooks/useStudents.js'
import { studentService } from '../services/studentService.js'

export default function StudentProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const { data: student, loading, error } = useStudents((signal) => studentService.get(id, signal), id)

  return (
    <>
      <PageHeader title="Student profile">
        <Button variant="secondary" to="/students" icon={ArrowLeft}>Back</Button>
        {student && <Button to={`/students/${id}/edit`} icon={Pencil}>Edit</Button>}
        {student && <Button variant="danger" icon={Trash2} onClick={() => setConfirming(true)}>Delete</Button>}
      </PageHeader>
      {loading && <Loader />}
      {error && <EmptyState error title="Could not load this student" message={error} />}
      {student && <StudentDetails student={student} />}
      {confirming && student && (
        <DeleteModal student={student} onClose={() => setConfirming(false)}
          onDeleted={() => navigate('/students', { replace: true })} />
      )}
    </>
  )
}
