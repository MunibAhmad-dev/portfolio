/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react';
import { ME } from '../content';
import { SERVICES } from '../services';
import { Go } from './Go';

export default function Nav({ tone, atTop, solid }) {
  const [open, setOpen] = useState(false); // the whole menu, on a phone
  const [services, setServices] = useState(false);
  const bar = useRef(null);
  const trigger = useRef(null);
  const shut = () => { setOpen(false); setServices(false); };

  useEffect(() => {
    if (!open && !services) return undefined;
    const key = (e) => { if (e.key === 'Escape') { if (services) trigger.current?.focus(); shut(); } };
    const away = (e) => { if (!bar.current.contains(e.target)) shut(); };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', away);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', away); };
  }, [open, services]);

  return (
    <header ref={bar} className={`nav ink-${tone}${solid ? ` tone-${tone}` : ''}`} data-open={open} data-services={services} data-top={atTop}>
      <nav aria-label="Main">
        <Go className="brand" to="/" onClick={shut} aria-label="Munib Ahmad, home">Munib</Go>
        <div className="nav-links" id="nav-links">
          <Go to="/#work" onClick={shut}>Work</Go>
          <div className="nav-services" onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setServices(false); }}>
            <button ref={trigger} type="button" aria-expanded={services} aria-controls="nav-services" onClick={() => setServices(!services)}>
              Services
              <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" /></svg>
            </button>
            <ul id="nav-services">
              {SERVICES.map((s) => (
                <li key={s.id}><Go to={`/${s.id}`} className={`tone-${s.tone}`} onClick={shut}><b>{s.menu}</b><span>{s.note}</span></Go></li>
              ))}
            </ul>
          </div>
          <Go to="/vfx" onClick={shut}>VFX</Go>
          <Go to="/#about" onClick={shut}>About</Go>
          <a href={ME.resume} target="_blank" rel="noreferrer" onClick={shut}>Résumé</a>
        </div>
        <Go className="nav-message" to="/#contact" onClick={shut}>Message me</Go>
        <button type="button" className="nav-toggle" aria-expanded={open} aria-controls="nav-links" onClick={() => { setOpen(!open); setServices(false); }}>
          {open ? 'Close' : 'Menu'}
        </button>
      </nav>
    </header>
  );
}
