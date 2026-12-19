/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react';
import { ME } from '../content';

const LINKS = [['Work', '#work'], ['Security', '#research'], ['About', '#about'], ['Contact', '#contact']];

export default function Nav({ tone, atTop, solid }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className={`nav ink-${tone}${solid ? ` tone-${tone}` : ''}`} data-open={open} data-top={atTop}>
      <nav aria-label="Main">
        <a className="brand" href="#top" aria-label="Munib Ahmad, back to top">Munib</a>
        <div className="nav-links" id="nav-links">
          {LINKS.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
          <a href={ME.resume} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>Résumé</a>
        </div>
        <button type="button" className="nav-toggle" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </nav>
    </header>
  );
}
