import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../common/Modal.jsx'
import Button from '../common/Button.jsx'
import { studentService } from '../../services/studentService.js'
import { errorMessage } from '../../services/api.js'

export default function DeleteModal({ student, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    setBusy(true)
    try {
      await studentService.remove(student.id)
      toast.success(`${student.full_name} deleted`)
      onDeleted()
    } catch (error) {
      toast.error(errorMessage(error))
      setBusy(false)
    }
  }

  return (
    <Modal title="Delete student?" onClose={busy ? () => {} : onClose}>
      <p className="text-sm text-slate-600">
        This permanently removes <strong>{student.full_name}</strong> ({student.roll_number}). It cannot be undone.
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="danger" icon={Trash2} loading={busy} onClick={remove}>Delete</Button>
      </div>
    </Modal>
  )
}
