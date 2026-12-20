/* eslint-disable react/prop-types */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import gsap from 'gsap';
import { PAGES, VFX } from '../services';
import { ME, OPEN_SOURCE, PROJECTS } from '../content';
import { Go } from './Go';

const WORLDS = {
  web: () => import('../three/worlds/web'),
  ios: () => import('../three/worlds/ios'),
  android: () => import('../three/worlds/android'),
  desktop: () => import('../three/worlds/desktop'),
  security: () => import('../three/worlds/security'),
  'system-design': () => import('../three/worlds/system-design'),
  vfx: () => import('../three/worlds/vfx'),
};
const HOLD = 1.5; // how many extra screens a stop stays pinned
const STAY = 8.5; // seconds a stop gets when the tour plays itself
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function ServicePage() {
  const { slug } = useParams();
  const service = PAGES.find((s) => s.id === slug);
  return service ? <Service key={slug} service={service} /> : <Missing />;
}

function Missing() {
  return (
    <section className="missing tone-plum" data-tone="plum">
      <h1>There is no page here</h1>
      <p>The address may have a typo, or the page has moved. These ones exist:</p>
      <ul>{[['/', 'Home'], ...PAGES.map((s) => [`/${s.id}`, s.menu])].map(([to, t]) => <li key={to}><Go to={to}>{t}</Go></li>)}</ul>
    </section>
  );
}

/** Where the work has been seen, who it was for, and what they said. */
function Credits({ credits, clients, quotes }) {
  return (
    <>
      <section className="credits tone-night" data-tone="night" aria-labelledby="credits-title">
        <h2 id="credits-title">Credited on IMDb</h2>
        <ul className="films">{credits.map((c) => <li key={c.title}><b>{c.title}</b> <span>{c.year}</span></li>)}</ul>
        <a className="btn line" href={ME.imdb} target="_blank" rel="noreferrer">See my IMDb page</a>
        <dl className="clients">{clients.map(([who, where, what]) => <div key={who}><dt>{who}, {where}</dt><dd>{what}</dd></div>)}</dl>
      </section>
      <section className="said tone-chroma" data-tone="chroma" aria-labelledby="said-title">
        <h2 id="said-title">From clients on Fiverr</h2>
        <ul>{quotes.map(([words, who, where]) => <li key={who}><blockquote>{words}</blockquote><p>{who}, {where}</p></li>)}</ul>
      </section>
    </>
  );
}

function Service({ service }) {
  const { id, tone, title, intro, stops } = service;
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const titleRef = useRef(null);
  const world = useRef(null);
  const film = useRef(null); // whatever is moving the page for the visitor
  const [state, setState] = useState('loading'); // loading | ready | failed
  const [now, setNow] = useState(0); // the stop on stage; 0 is the title, -1 is past the end
  const [playing, setPlaying] = useState(false);
  const [acted, setActed] = useState(0); // the stop whose own button is pressed, 0 for none

  /* ── the 3D world, led by the scroll ── */
  useEffect(() => {
    const stage = stageRef.current;
    const pins = [...stage.querySelectorAll('[data-pin]')];
    const reduced = calm();
    let gone = false;
    let raf = 0;
    const update = () => {
      raf = 0;
      const box = stage.getBoundingClientRect();
      const screen = pins[0].offsetHeight;
      const narrow = innerWidth < 900 || innerWidth / innerHeight < 1.05;
      let index = 0;
      pins.forEach((pin, i) => { if (-box.top >= pin.parentElement.offsetTop) index = i; });
      const section = pins[index].parentElement;
      const into = -box.top - section.offsetTop;
      const pinned = section.offsetHeight - screen;
      const travel = clamp((into - pinned) / screen);
      pins.forEach((pin, i) => {
        if (i === 0) return;
        pin.style.opacity = i === index ? (i === pins.length - 1 ? 1 : 1 - smooth(0.02, narrow ? 0.2 : 0.3, travel)) : i === index + 1 ? smooth(narrow ? 0.8 : 0.66, 1, travel) : 0;
      });
      world.current?.setProgress(reduced ? index + (travel > 0.5 ? 1.25 : 0.25) : index + clamp(into / pinned) / 2 + travel / 2);
      const on = travel > 0.5 ? index + 1 : index;
      setNow(box.bottom < innerHeight * 0.98 ? -1 : Math.min(on, pins.length - 1));
      const behind = [...stage.querySelectorAll('[data-tone]')].filter((s) => s.getBoundingClientRect().top <= innerHeight * 0.5).at(-1);
      if (behind) world.current?.setBackdrop(getComputedStyle(behind).backgroundColor);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    Promise.all([import('../three/world'), WORLDS[id]()])
      .then(([{ createWorld }, made]) => (gone ? null : createWorld(canvasRef.current, {
        build: made.default, reduced, onReady: () => { if (!gone) setState('ready'); },
      })))
      .then((made) => {
        if (!made) return;
        if (gone) { made.dispose(); return; }
        world.current = made;
        if (import.meta.env.DEV) window.__world = made;
        update();
      })
      .catch((err) => {
        console.warn('The 3D scene is unavailable, showing the page without it.', err);
        if (!gone) setState('failed');
      });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      world.current?.dispose();
      world.current = null;
    };
  }, [id]);

  /* ── the title: as wide as the page lets it be, and it opens up to that width ── */
  useLayoutEffect(() => {
    const el = titleRef.current;
    const fit = () => {
      const was = el.style.getPropertyValue('--stretch'); // measured fully open, wherever the opening has got to
      el.style.setProperty('--stretch', 125);
      el.style.fontSize = '100px';
      const wide = innerWidth >= 900 && innerWidth / innerHeight >= 1.05;
      const room = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2;
      const size = (room / el.offsetWidth) * 100;
      el.style.fontSize = wide ? `${Math.min(size, innerHeight * 0.3)}px` : '';
      if (was) el.style.setProperty('--stretch', was);
    };
    fit();
    let live = true;
    document.fonts?.ready.then(() => { if (live) fit(); });
    window.addEventListener('resize', fit);
    const open = calm() ? null : gsap.fromTo(el, { '--stretch': 50 }, { '--stretch': 125, duration: 1.3, ease: 'power3.out', delay: 0.15 });
    return () => { live = false; window.removeEventListener('resize', fit); open?.kill(); };
  }, []);

  /* ── the tour ── */
  const place = (i, hold) => {
    const section = stageRef.current.querySelectorAll('[data-pin]')[i].parentElement;
    const top = stageRef.current.getBoundingClientRect().top + scrollY + section.offsetTop;
    return top + hold * (section.offsetHeight - innerHeight) + (i ? 2 : 0);
  };
  const halt = useCallback(() => { film.current?.kill(); film.current = null; setPlaying(false); }, []);
  const scroller = () => {
    const at = { y: scrollY };
    return [at, () => window.scrollTo({ top: at.y, behavior: 'instant' })];
  };
  const go = (i) => {
    halt();
    if (state === 'failed' || calm()) { window.scrollTo({ top: place(i, 0.5), behavior: 'instant' }); return; }
    const [at, onUpdate] = scroller();
    film.current = gsap.to(at, { y: place(i, i ? 0.8 : 0), duration: 2, ease: 'power2.inOut', onUpdate });
  };
  const play = () => {
    if (state === 'failed' || calm()) { go(1); return; }
    halt();
    const [at, onUpdate] = scroller();
    const line = gsap.timeline({ onUpdate, onComplete: () => setPlaying(false) });
    const y = scrollY;
    const ended = y >= place(stops.length, 0.9);
    for (let i = 1; i <= stops.length; i++) {
      const from = place(i, 0);
      const to = place(i, 1);
      if (!ended && y >= to) continue;
      if (ended || y < from) line.to(at, { y: from, duration: i === 1 ? 1.8 : 2.1, ease: 'power1.inOut' });
      line.to(at, { y: to, duration: STAY * (ended || y < from ? 1 : (to - y) / (to - from)), ease: 'none' });
    }
    film.current = line;
    setPlaying(true);
  };
  useEffect(() => { // any push of their own gives the page back to the visitor
    const keys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'];
    const onKey = (e) => { if (keys.includes(e.key) && !(e.key === ' ' && e.target.closest?.('button'))) halt(); };
    window.addEventListener('wheel', halt, { passive: true });
    window.addEventListener('touchmove', halt, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      halt();
      window.removeEventListener('wheel', halt);
      window.removeEventListener('touchmove', halt);
      window.removeEventListener('keydown', onKey);
    };
  }, [halt]);

  const act = (n) => { world.current?.act(acted !== n, n); setActed(acted === n ? 0 : n); };
  const work = service.work.map((n) => PROJECTS.find((p) => p.name === n));
  const extra = OPEN_SOURCE.find((o) => o.name === service.extra);
  const next = PAGES[(PAGES.indexOf(service) + 1) % PAGES.length];
  const on = now > 0;
  const say = { makes: 'What I can build for you', tools: 'Built with', ask: 'Tell me what you need built', ...service.say };

  return (
    <>
      <div ref={stageRef} className="stage world" data-scene={state}>
        <div className="track" aria-hidden="true"><canvas ref={canvasRef} className="canvas" /></div>
        <section id="top" className={`chapter tone-${tone}`} data-tone={tone} style={{ '--hold': 0.35 }}>
          <div data-pin className="pin opening">
            <h1 ref={titleRef} tabIndex={-1}>{title}</h1>
            {state === 'failed' && <img className="opening-still" src={`/services/${id}.webp`} alt="" width="900" height="700" />}
            <div className="opening-foot">
              <p>{intro}</p>
              <div className="actions">
                <button type="button" className="btn solid" onClick={play}>Take the tour</button>
                <Go className="btn line" to="/#contact">Start a project</Go>
              </div>
            </div>
          </div>
        </section>
        {stops.map((s, i) => (
          <section key={s.name} className={`chapter tone-${s.tone ?? tone}`} data-tone={s.tone ?? tone} style={{ '--hold': HOLD }}>
            <div data-pin className={`pin ${i % 2 ? 'right' : 'left'}`} inert={on && now !== i + 1 ? '' : undefined}>
              <div className="copy">
                <h2>{s.title}</h2>
                <p>{s.body}</p>
                {s.act && state === 'ready' && <button type="button" className="btn line" aria-pressed={acted === i + 1} onClick={() => act(i + 1)}>{s.act[acted === i + 1 ? 1 : 0]}</button>}
              </div>
            </div>
          </section>
        ))}
      </div>

      {state !== 'failed' && (
        <nav className={`rail ink-${on ? stops[now - 1].tone ?? tone : tone}`} aria-label="Tour" data-on={on} inert={on ? undefined : ''}>
          {!calm() && (
            <button type="button" className="rail-play" onClick={playing ? halt : play} aria-label={playing ? 'Pause the tour' : 'Play the tour'}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">{playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4l13 8-13 8z" />}</svg>
            </button>
          )}
          <ol>
            {stops.map((s, i) => (
              <li key={s.name}>
                <button type="button" aria-current={now === i + 1 ? 'step' : undefined} data-been={now >= i + 1} onClick={() => go(i + 1)}><span>{s.name}</span></button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div data-solid className="after">
        {service.credits && <Credits {...service} />}
        <section className="makes tone-white" data-tone="white" aria-labelledby="makes-title">
          <h2 id="makes-title">{say.makes}</h2>
          <dl>{service.makes.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </section>

        {(work.length > 0 || extra || service.profiles) && (
          <section className="shown tone-paper" data-tone="paper" aria-labelledby="shown-title">
            <h2 id="shown-title">{work.length ? 'Where I’ve done it' : 'Where to find my work'}</h2>
            <div className="shown-list" data-count={work.length}>
              {work.map((p) => (
                <article key={p.name}>
                  <img src={`/work/${p.image}.webp`} alt="" width="1280" height="752" loading="lazy" />
                  <h3>{p.name}</h3>
                  <p>{p.about}</p>
                  {p.href && <a className="text-link" href={p.href} target="_blank" rel="noreferrer">{p.link}</a>}
                </article>
              ))}
            </div>
            {(extra || service.profiles) && (
              <div className="shown-more">
                {extra && <p><a className="text-link" href={extra.href} target="_blank" rel="noreferrer">{extra.name} on GitHub</a> {extra.about}</p>}
                {service.profiles && <p>I also take part in bug bounty programs on <a className="text-link" href={ME.bugcrowd} target="_blank" rel="noreferrer">Bugcrowd</a> and <a className="text-link" href={ME.hackerone} target="_blank" rel="noreferrer">HackerOne</a>.</p>}
              </div>
            )}
          </section>
        )}

        <section className={`stratum tone-${tone}`} data-tone={tone}>
          <h3>{say.tools}</h3>
          <ul>{service.tools.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>

        <section className="ask tone-plum" data-tone="plum">
          <h2>{say.ask}</h2>
          <div className="actions">
            <Go className="btn solid" to="/#contact">Start a project</Go>
            {id === VFX.id
              ? <a className="btn line" href={ME.fiverr} target="_blank" rel="noreferrer">See my Fiverr profile</a>
              : <a className="btn line" href={`mailto:${ME.email}`}>Email me</a>}
          </div>
        </section>

        <Go className={`next tone-${next.tone === 'plum' ? 'night' : next.tone}`} data-tone={next.tone} to={`/${next.id}`}>
          <span>Next</span>
          <strong>{next.title}</strong>
          <img src={`/services/${next.id}.webp`} alt="" width="900" height="700" loading="lazy" />
        </Go>
      </div>
    </>
  );
}
