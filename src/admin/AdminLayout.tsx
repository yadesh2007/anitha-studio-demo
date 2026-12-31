import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Film, House, Image, Layers3, Lock, LogOut, Menu, Settings, Users, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

const links = [
  { label: 'Dashboard', to: '/admin', icon: House },
  { label: 'Homepage Manager', to: '/admin/homepage', icon: Layers3, aliases: ['/admin/slides', '/admin/highlights'] },
  { label: 'Events & Collections', to: '/admin/events', icon: CalendarDays },
  { label: 'Media Library', to: '/admin/media', icon: Image },
  { label: 'Private Galleries', to: '/admin/private', icon: Lock },
  { label: 'Films & Reels', to: '/admin/films', icon: Film },
  { label: 'Studio Details', to: '/admin/studio', icon: Users },
  { label: 'Website Settings', to: '/admin/settings', icon: Settings },
]

export function AdminLayout({ email, signOut, signingOut, children }: {
  email: string; signOut: () => void; signingOut: boolean; children: ReactNode
}) {
  const [collapsed, setCollapsed] = useState(false)
  const drawer = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()
  const activePath = pathname.replace(/\/+$/, '')
  useEffect(() => { drawer.current?.close() }, [pathname])
  const nav = () => <nav aria-label="Administration">
    {links.map(({ label, to, icon: Icon, aliases }) => <Link key={to} to={to}
      aria-current={activePath === to || aliases?.includes(activePath) || (to !== '/admin' && activePath.startsWith(to + '/')) ? 'page' : undefined}
      className="cms-nav-link" title={label}><Icon size={19} aria-hidden="true" /><span>{label}</span></Link>)}
    <div className="cms-nav-actions">
      <a className="cms-nav-link" href="/" target="_blank" rel="noreferrer" title="View Website"><ArrowUpRight size={19} aria-hidden="true" /><span>View Website</span></a>
      <button className="cms-nav-link" type="button" disabled={signingOut} onClick={() => { drawer.current?.close(); signOut() }} title="Sign Out"><LogOut size={19} aria-hidden="true" /><span>Sign Out</span></button>
    </div>
  </nav>
  const brand = <Link className="cms-brand" to="/admin"><span>AS</span><strong>Anitha Studio</strong></Link>
  return <div className={`cms-shell ${collapsed ? 'cms-collapsed' : ''}`}>
    <a className="skip-link" href="#cms-main">Skip to content</a>
    <aside className="cms-sidebar">
      <div className="cms-sidebar-top">
        {brand}
        <button className="cms-icon cms-collapse" type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(value => !value)}>
          {collapsed ? <ChevronRight size={19} /> : <ChevronLeft size={19} />}
        </button>
      </div>
      {nav()}
    </aside>
    <dialog ref={drawer} className="cms-drawer" aria-label="Administration menu" onClick={event => {
      if (event.target === event.currentTarget) drawer.current?.close()
    }}>
      <div>
        <div className="cms-drawer-header">{brand}<button className="cms-icon" type="button" onClick={() => drawer.current?.close()} aria-label="Close menu"><X size={20} /></button></div>
        {nav()}
      </div>
    </dialog>
    <header className="cms-header">
      <button className="cms-icon cms-menu" type="button" aria-label="Open admin menu" onClick={() => drawer.current?.showModal()}><Menu size={22} /></button>
      <div className="cms-header-tools">
        <div className="cms-admin-identity"><span className="cms-avatar" aria-hidden="true">{email.slice(0, 1).toUpperCase()}</span><span className="cms-profile-label">Administrator<small title={email}>{email}</small></span></div>
      </div>
    </header>
    <main id="cms-main" className="cms-main" tabIndex={-1}>{children}</main>
  </div>
}

export function Heading({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return <div className="cms-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children}</div>
}

export function Feedback({ error, notice }: { error?: string; notice?: string }) {
  if (error) return <p role="alert" className="cms-feedback cms-error">{error}</p>
  if (notice) return <p role="status" className="cms-feedback cms-success">{notice}</p>
  return null
}

export function Loading({ error, retry }: { error?: string; retry?: () => void }) {
  return error ? <div className="cms-box"><Feedback error={error} />{retry && <button className="cms-button" type="button" onClick={retry}>Try again</button>}</div>
    : <p className="cms-box" role="status">Loading…</p>
}

