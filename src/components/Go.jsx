/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';

export const loadServicePage = () => import('./ServicePage');

/** The sheets that cross the screen between pages, one per layer of the machine. */
export const Curtain = () => (
  <div className="curtain" aria-hidden="true">
    {['plum', 'crimson', 'teal', 'yellow', 'lavender', 'night'].map((t) => <i key={t} className={`tone-${t}`} />)}
  </div>
);

let busy = false;
async function travel(navigate, to) {
  if (busy) return;
  const sheets = document.querySelectorAll('.curtain i');
  const go = async () => {
    document.documentElement.dataset.moving = ''; // no smooth scrolling while pages change
    navigate(to);
    await new Promise((r) => setTimeout(r, 120));
    delete document.documentElement.dataset.moving;
    if (!to.includes('#')) document.querySelector('main h1')?.focus({ preventScroll: true });
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { await go(); return; }
  busy = true;
  gsap.killTweensOf(sheets); // the last curtain may still be lifting
  try {
    const ready = loadServicePage();
    await gsap.fromTo(sheets, { yPercent: 101 }, { yPercent: 0, duration: 0.5, stagger: 0.05, ease: 'power3.inOut' });
    await ready;
    await go();
  } finally {
    busy = false; // the new page is there, so its links work from here on
    gsap.to(sheets, { yPercent: -101, duration: 0.55, stagger: { each: 0.045, from: 'end' }, ease: 'power3.inOut', onComplete: () => gsap.set(sheets, { yPercent: 101 }) });
  }
}

/** A link inside the site. `to` is a path, or a path with the section to land on. */
export function Go({ to, onClick, children, ...rest }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [path, hash] = to.split('#');
  if (hash && path === pathname) return <a href={`#${hash}`} onClick={onClick} {...rest}>{children}</a>;
  const click = (e) => {
    onClick?.(e);
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; // a new tab is theirs to open
    e.preventDefault();
    if (path === pathname) window.scrollTo({ top: 0 });
    else travel(navigate, to);
  };
  return <a href={to} aria-current={path === pathname && !hash ? 'page' : undefined} onClick={click} onPointerEnter={loadServicePage} {...rest}>{children}</a>;
}
