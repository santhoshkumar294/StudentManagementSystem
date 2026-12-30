import EmptyState from '../components/common/EmptyState.jsx'
import Button from '../components/common/Button.jsx'

export default function NotFound() {
  return (
    <EmptyState title="Page not found (404)" message="The address may be mistyped."
      action={<Button to="/">Go to dashboard</Button>} />
  )
}
