import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, UserPlus } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader.jsx'
import Button from '../components/common/Button.jsx'
import Loader from '../components/common/Loader.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StudentSearch from '../components/students/StudentSearch.jsx'
import StudentTable from '../components/students/StudentTable.jsx'
import DeleteModal from '../components/students/DeleteModal.jsx'
import { useStudents } from '../hooks/useStudents.js'
import { studentService } from '../services/studentService.js'

const PER_PAGE = 10

export default function Students() {
  // Filters live in the URL, so refresh and the back button keep them.
  const [params, setParams] = useSearchParams()
  const query = {
    search: params.get('search') ?? '',
    branch: params.get('branch') ?? '',
    year: params.get('year') ?? '',
    sort: params.get('sort') ?? 'created_at',
    order: params.get('order') ?? 'desc',
    page: Math.max(1, Number(params.get('page')) || 1),
  }
  const [deleting, setDeleting] = useState(null)
  const { data, loading, error, reload } = useStudents(
    (signal) => studentService.list({ ...query, per_page: PER_PAGE }, signal),
    JSON.stringify(query),
  )

  const update = useCallback((changes) => {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (!('page' in changes)) next.delete('page')
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
      return next
    }, { replace: true })
  }, [setParams])

  const pages = data ? Math.max(1, Math.ceil(data.total / PER_PAGE)) : 1
  useEffect(() => { // e.g. after deleting the only record on the last page
    if (data && query.page > pages) update({ page: String(pages) })
  }, [data, pages, query.page, update])

  const filtering = query.search || query.branch || query.year

  return (
    <>
      <PageHeader title="Students" subtitle={data ? `${data.total} ${filtering ? 'matching' : 'total'}` : 'Manage student records'}>
        <Button to="/students/new" icon={UserPlus}>Add student</Button>
      </PageHeader>
      <div className="card space-y-5">
        <StudentSearch search={query.search} branch={query.branch} year={query.year} onChange={update} />
        {loading && <Loader />}
        {error && <EmptyState error title="Could not load students" message={error} action={<Button onClick={reload}>Retry</Button>} />}
        {data && !loading && data.total === 0 && (
          <EmptyState title={filtering ? 'No matches' : 'No students yet'}
            message={filtering ? 'Try a different search or clear the filters.' : 'Add your first student to get started.'}
            action={!filtering && <Button to="/students/new">Add student</Button>} />
        )}
        {data && !loading && data.students.length > 0 && (
          <>
            <StudentTable students={data.students} sort={query.sort} order={query.order} onDelete={setDeleting}
              onSort={(key) => update({ sort: key, order: query.sort === key && query.order === 'asc' ? 'desc' : 'asc' })} />
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>Page {query.page} of {pages}</span>
              <div className="flex gap-2">
                <Button variant="secondary" icon={ChevronLeft} disabled={query.page <= 1} onClick={() => update({ page: String(query.page - 1) })}>Previous</Button>
                <Button variant="secondary" disabled={query.page >= pages} onClick={() => update({ page: String(query.page + 1) })}>Next <ChevronRight size={16} /></Button>
              </div>
            </div>
          </>
        )}
      </div>
      {deleting && (
        <DeleteModal student={deleting} onClose={() => setDeleting(null)}
          onDeleted={() => { setDeleting(null); reload() }} />
      )}
    </>
  )
}
