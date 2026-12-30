import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../services/api.js'

/**
 * Runs an API request and tracks loading, data and error.
 * `key` is a string: when it changes, the request runs again.
 */
export function useStudents(request, key) {
  const [state, setState] = useState({ data: null, loading: true, error: '', key })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState((s) => ({ ...s, loading: true, error: '' }))
    request(controller.signal)
      .then((data) => setState({ data, loading: false, error: '', key }))
      .catch((e) => {
        if (controller.signal.aborted) return
        setState({ data: null, loading: false, error: errorMessage(e), key })
      })
    return () => controller.abort()
    // `request` is recreated each render; `key` says when it really changed.
  }, [key, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const stale = state.key !== key // never show another record's data
  return {
    data: stale ? null : state.data,
    loading: state.loading || stale,
    error: stale ? '' : state.error,
    reload,
  }
}
