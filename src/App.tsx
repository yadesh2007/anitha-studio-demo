import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { domAnimation, LazyMotion, m, MotionConfig, useReducedMotion } from 'framer-motion'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Footer, WhatsAppButton } from './components/Footer'
import { Navbar } from './components/Navbar'
import { pageMetadata, metadataTags, notFoundMetadata } from './config/metadata'
import { usePublicCatalog, useStudioProfile } from './photos/PhotoCatalog'
import { businessSchema, demoContactEnabled, phoneHref, studio } from './config/studio'
import { About, Contact, Home, NotFound, OccasionGallery, Portfolio } from './pages/Pages'

const Admin = lazy(() => import('./pages/Admin'))
const Films = lazy(() => import('./pages/Stories').then(module => ({ default: module.Films })))
const ClientGallery = lazy(() => import('./pages/Stories').then(module => ({ default: module.ClientGallery })))

function PageTransition({ children, initialPage }: { children: React.ReactNode; initialPage: boolean }) {
  const reduced = useReducedMotion()
  return <div className="press-page">
    {!reduced && !initialPage && <m.div aria-hidden="true" className="press-page-curtain" initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ duration: .49, ease: [.22, .72, .2, 1] }} />}
    <m.div initial={reduced || initialPage ? false : { y: 11, opacity: .8 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: reduced ? 0 : .45 }}>{children}</m.div>
  </div>
}

export function App() {
  const location = useLocation()
  const { pathname, hash } = location
  const path = pathname.replace(/\/+$/, '') || '/'
  const previous = useRef(location)
  const initialPage = useRef(location)
  const identityCallback = path === '/' && /(?:^#|&)(?:invite_token|recovery_token|confirmation_token|access_token)=/.test(hash)
  const adminRoute = /^\/admin(?:\/|$)/i.test(path)
  const { events: occasions, loading } = usePublicCatalog()
  const profile = useStudioProfile()
  const collection = occasions.find(item => path === `/portfolio/${item.slug}`)

  useLayoutEffect(() => {
    const moved = previous.current.pathname !== pathname || previous.current.hash !== hash
    previous.current = location
    if (hash) {
      const section = document.getElementById(hash.slice(1))
      if (section) {
        section.scrollIntoView()
        if (moved && section.tabIndex === -1) section.focus({ preventScroll: true })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (moved) document.getElementById(adminRoute ? 'cms-main' : 'main-content')?.focus({ preventScroll: true })
  }, [pathname, hash, location, adminRoute])

  useEffect(() => {
    const initial = adminRoute ? pageMetadata['/admin']! : collection ? {
      title: `${collection.name} | Anitha Studio`,
      description: collection.description || `Browse the ${collection.name} photography collection.`,
      image: collection.cover?.src,
      imageAlt: collection.cover?.alt,
    } : /^\/portfolio\/[^/]+$/.test(path) ? (loading ? pageMetadata[path] ?? pageMetadata['/portfolio']! : notFoundMetadata) : pageMetadata[path] ?? notFoundMetadata
    const data = { ...initial, title: initial.title.replaceAll(studio.name, profile.name).replaceAll(studio.locality, profile.locality),
      description: initial.description.replaceAll(studio.name, profile.name).replaceAll(studio.locality, profile.locality) }
    const origin = import.meta.env.VITE_SITE_URL || window.location.origin
    document.title = data.title
    document.head.querySelectorAll('[data-route-meta]').forEach(element => element.remove())
    for (const { key, value, property } of metadataTags(data, path, origin, profile.name)) {
      const meta = document.createElement('meta')
      meta.setAttribute(property ? 'property' : 'name', key)
      meta.setAttribute('content', value)
      meta.dataset.routeMeta = ''
      document.head.append(meta)
    }
    if (!data.noindex && import.meta.env.VITE_SITE_URL) {
      const canonical = document.createElement('link')
      canonical.rel = 'canonical'
      canonical.href = origin.replace(/\/$/, '') + path
      canonical.dataset.routeMeta = ''
      document.head.append(canonical)
    }
    const schema = document.querySelector<HTMLScriptElement>('script[type="application/ld+json"]')
    if (schema && !adminRoute) schema.textContent = JSON.stringify({ ...businessSchema,
      name: profile.name, telephone: demoContactEnabled ? undefined : phoneHref(profile.phone).slice(4), sameAs: profile.instagram ? [profile.instagram] : [],
      hasMap: profile.maps || undefined, address: { ...businessSchema.address, streetAddress: profile.street,
        addressLocality: profile.locality, addressRegion: profile.region, postalCode: profile.postalCode },
    })
  }, [path, adminRoute, collection, loading, profile])

  if (adminRoute && import.meta.env.VITE_STATIC_DEMO === 'true') return <main className="frame interior">
    <h1>Photo Manager</h1>
    <p>This gallery demo is read-only. <a href="https://graceful-madeleine-365663.netlify.app/admin/">Open the studio admin on Netlify.</a></p>
  </main>

  if (adminRoute) return <MotionConfig reducedMotion="user"><LazyMotion features={domAnimation}>
    <Suspense fallback={<p className="frame interior" role="status">Loading photo manager…</p>}>
      <Routes><Route path="/admin/*" element={<Admin />} /></Routes>
    </Suspense>
  </LazyMotion></MotionConfig>

  return <MotionConfig reducedMotion="user">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Navbar />
    <main id="main-content" className="press-main" tabIndex={-1}>
      <LazyMotion features={domAnimation}>
        <PageTransition key={pathname} initialPage={initialPage.current.key === location.key}>
          <Routes location={location}>
            <Route path="/" element={identityCallback ? <Navigate replace to={{ pathname: "/admin", hash }} /> : <Home />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/portfolio/:slug" element={<OccasionGallery />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/enquiry" element={<Navigate replace to="/contact#booking" />} />
            <Route path="/films" element={<Suspense fallback={<p className="frame interior" role="status">Loading films…</p>}><Films /></Suspense>} />
            <Route path="/client" element={<Suspense fallback={<p className="frame interior" role="status">Opening gallery…</p>}><ClientGallery /></Suspense>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </PageTransition>
      </LazyMotion>
    </main>
    <Footer />
    <WhatsAppButton />
  </MotionConfig>
}





