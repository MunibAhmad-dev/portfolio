import { Suspense, lazy, useEffect, useState } from 'react';
import { Outlet, RouterProvider, ScrollRestoration, createBrowserRouter, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import Nav from './components/Nav';
import Stage from './components/Stage';
import Doors, { SetDoor } from './components/Doors';
import Details from './components/Details';
import Contact from './components/Contact';
import Finale from './components/Finale';
import { Curtain, loadServicePage } from './components/Go';
import { PAGES } from './services';

const ServicePage = lazy(loadServicePage);
const SITE = 'https://munibahmadvfx.vercel.app';
const HOME = { // as in index.html
  title: 'Munib Ahmad, full-stack engineer and security researcher',
  meta: 'Munib Ahmad is a full-stack engineer and security researcher in Pakistan who builds and tests complete products: React interfaces, Node.js APIs, databases, desktop and mobile apps.',
};

function Home() {
  const [tourCall, setTourCall] = useState(0);
  return (
    <>
      <Stage />
      <Doors />
      <SetDoor />
      <Details />
      <Contact onTour={() => setTourCall((n) => n + 1)} />
      <Finale tourCall={tourCall} />
    </>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const [tone, setTone] = useState('plum');
  const [solid, setSolid] = useState(false); // past the pinned stage, text scrolls under the bar
  const [atTop, setAtTop] = useState(true);
  const home = pathname === '/';

  // the bar takes its colour from whichever section is under it
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const under = [...document.querySelectorAll('main [data-tone]')].filter((s) => s.getBoundingClientRect().top <= 36).at(-1);
      setTone(under?.dataset.tone ?? 'plum');
      const top = (s) => document.querySelector(s)?.getBoundingClientRect().top ?? Infinity;
      setSolid(top('[data-solid]') < 0 && top('#finale') > 2);
      setAtTop(scrollY < innerHeight * 0.4);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(read); };
    window.addEventListener('scroll', queue, { passive: true });
    const seen = new MutationObserver(queue); // a page's sections arrive after its route does
    seen.observe(document.querySelector('main'), { childList: true });
    read();
    return () => { cancelAnimationFrame(raf); seen.disconnect(); window.removeEventListener('scroll', queue); };
  }, [pathname]);

  useEffect(() => {
    const service = PAGES.find((s) => `/${s.id}` === pathname);
    document.title = service ? `${service.title} | Munib Ahmad` : home ? HOME.title : 'Page not found | Munib Ahmad';
    document.querySelector('meta[name="description"]')?.setAttribute('content', service?.meta ?? HOME.meta);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `${SITE}${pathname}`);
  }, [pathname, home]);

  return (
    <>
      <a className="skip" href={home ? '#work' : '#main'}>{home ? 'Skip to my work' : 'Skip to the page'}</a>
      <Nav tone={tone} atTop={atTop && home} solid={solid} />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div style={{ height: '100vh' }} />}><Outlet /></Suspense>
      </main>
      <Curtain />
      <ScrollRestoration />
      <Analytics />
    </>
  );
}

const router = createBrowserRouter([
  { element: <Shell />, children: [{ path: '/', element: <Home /> }, { path: '/:slug', element: <ServicePage /> }, { path: '*', element: <ServicePage /> }] },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
