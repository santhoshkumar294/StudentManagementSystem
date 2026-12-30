import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import Loader from './components/common/Loader.jsx'
import EmptyState from './components/common/EmptyState.jsx'
import Button from './components/common/Button.jsx'
import MainLayout from './components/layout/MainLayout.jsx'
import Login from './pages/Login.jsx'
import Students from './pages/Students.jsx'
import AddStudent from './pages/AddStudent.jsx'
import StudentProfile from './pages/StudentProfile.jsx'
import Settings from './pages/Settings.jsx'
import NotFound from './pages/NotFound.jsx'

// Pages with charts load on demand, keeping the first download small.
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Analytics = lazy(() => import('./pages/Analytics.jsx'))

// The API and database enforce access. This guard only controls what is shown.
function Protected({ children }) {
  const { user, loading, error, retry } = useAuth()
  const location = useLocation()
  if (loading) return <Loader label="Checking your session…" fullScreen />
  if (error) {
    return (
      <EmptyState title="Can't reach the server" message={error}
        action={<Button onClick={retry}>Try again</Button>} />
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

export default function App() {
  return (
    <Suspense fallback={<Loader fullScreen />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected><MainLayout /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="students/new" element={<AddStudent key="new" />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="students/:id/edit" element={<AddStudent key="edit" />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
