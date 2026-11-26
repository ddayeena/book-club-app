import { useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router'
import useAuth from '../hooks/useAuth.js'
import AppButton from '../components/ui/AppButton.jsx'

export default function LogoutPage() {
  const { user, logout } = useAuth()
  const userId = user?.id
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const operation = useRef(null)
  const retrying = useRef(false)
  useEffect(() => {
    // Account-scoped providers may remount this page after successful logout.
    if (!userId) return
    let alive = true
    operation.current ??= logout()
    operation.current.then((value) => { if (alive) setResult(value) })
    return () => { alive = false }
  }, [logout, userId])
  async function retryLogout() {
    if (retrying.current) return
    retrying.current = true
    setBusy(true)
    try {
      operation.current = logout()
      setResult(await operation.current)
    } finally {
      retrying.current = false
      setBusy(false)
    }
  }
  if (!userId || result?.ok) return <Navigate to="/" replace />
  if (result) return <><p role="alert">{result.message}</p><AppButton disabled={busy} onClick={retryLogout}>Повторити вихід</AppButton></>
  return <p role="status">Вихід…</p>
}
