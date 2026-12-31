import { useEffect, useRef, useState, type FormEvent } from 'react'
import { acceptInvite, handleAuthCallback, login, logout, requestPasswordRecovery, updateUser } from '@netlify/identity'
import { Link, Route, Routes } from 'react-router-dom'
import { AdminLayout, Feedback, Loading } from '../admin/AdminLayout'
import { CreateEvent, EventEditor, EventList, EventPreview } from '../admin/Events'
import { Dashboard, HomepagePhotos, MediaLibrary, Settings, StudioPhotos } from '../admin/Views'
import { ManageFilms, PrivateGalleries } from '../admin/Stories'
import { EnquiryPhoto, HomepageManager } from '../admin/HomepageManager'
import { api, reason as errorMessage, RequestError } from '../admin/api'
import '../admin/admin.css'
type Session =
  | { view: 'loading' | 'login' | 'recovery' | 'denied' }
  | { view: 'invite'; token: string }
  | { view: 'ready'; email: string }

async function readSession(): Promise<Session> {
  try {
    const { email } = await api<{ email: string }>()
    return { view: 'ready', email }
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) return { view: 'login' }
    if (error instanceof RequestError && error.status === 403) return { view: 'denied' }
    throw error
  }
}

async function startSession(): Promise<Session> {
  if (window.location.hash) {
    const callback = await handleAuthCallback()
    if (callback?.type === 'invite' && callback.token) return { view: 'invite', token: callback.token }
    if (callback?.type === 'recovery') return { view: 'recovery' }
  }
  return readSession()
}

export default function Admin() {
  const [session, setSession] = useState<Session>({ view: 'loading' })


  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reset, setReset] = useState(false)
  const startup = useRef<Promise<Session> | null>(null)

  useEffect(() => {
    let mounted = true
    startup.current ??= startSession()
    startup.current.then(result => { if (mounted) setSession(result) }).catch(error => {
      if (!mounted) return
      setSession({ view: 'login' })
      setError(errorMessage(error))
    })
    return () => { mounted = false }
  }, [])

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (reset) {
        await requestPasswordRecovery(email)
        setReset(false)
        setNotice('If this email has an account, a password reset link will be sent.')
        return
      }
      if (session.view === 'invite') await acceptInvite(session.token, password)
      else if (session.view === 'recovery') await updateUser({ password })
      else await login(email, password)
      setSession(await readSession())
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await logout()
      setSession({ view: 'login' })
      setNotice('')
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  if (session.view === 'ready') return <AdminLayout email={session.email} signingOut={busy} signOut={() => void signOut()}>
    <Feedback error={error} />
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="events" element={<EventList />} />
      <Route path="events/new" element={<CreateEvent />} />
      <Route path="events/:slug" element={<EventEditor />} />
      <Route path="events/:slug/preview" element={<EventPreview />} />
      <Route path="homepage" element={<HomepageManager />} />
      <Route path="homepage/enquiry" element={<EnquiryPhoto />} />
      <Route path="slides" element={<HomepagePhotos slides />} />
      <Route path="highlights" element={<HomepagePhotos slides={false} />} />
      <Route path="media" element={<MediaLibrary />} />
      <Route path="films" element={<ManageFilms />} />
      <Route path="private" element={<PrivateGalleries />} />
      <Route path="studio" element={<StudioPhotos />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<p className="cms-box">This page was not found. <Link className="cms-link" to="/admin">Back to Dashboard</Link></p>} />
    </Routes>
  </AdminLayout>

  const passwordSetup = session.view === 'invite' || session.view === 'recovery'
  return <main id="cms-main" className="cms-auth">
    <div className="cms-auth-content">
      <Link to="/" className="cms-brand"><span>AS</span><strong>Anitha Studio</strong></Link>
      <div className="cms-box">
        <h1>Photo Manager</h1>
        {session.view === 'loading' && <Loading />}
        {(session.view === 'login' || passwordSetup) && <form className="cms-fields" onSubmit={authenticate}>
          <p>{passwordSetup ? 'Choose your password' : reset ? 'Reset password' : 'Administrator sign-in'}</p>
          {!passwordSetup && <label>Email address<input name="email" type="email" autoComplete="email" required /></label>}
          {!reset && <label>Password<input key={session.view} name="password" type="password"
            autoComplete={passwordSetup ? 'new-password' : 'current-password'} minLength={passwordSetup ? 10 : undefined} required /></label>}
          <button className="cms-button primary" disabled={busy} type="submit">
            {busy ? 'Please wait…' : reset ? 'Send reset link' : passwordSetup ? 'Save password' : 'Sign in'}
          </button>
          {!passwordSetup && <button type="button" className="cms-link" onClick={() => { setReset(!reset); setError(''); setNotice('') }}>
            {reset ? 'Back to sign-in' : 'Forgot password?'}
          </button>}
        </form>}
        {session.view === 'denied' && <div className="cms-fields">
          <h2>Administrator access required</h2>
          <p>Ask the site owner to assign this account the admin role.</p>
          <button className="cms-button" type="button" disabled={busy} onClick={() => void signOut()}>Sign out</button>
        </div>}
        <Feedback error={error} notice={notice} />
      </div>
    </div>
  </main>
}
