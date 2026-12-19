/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react';
import { STEPS } from '../content';

const X = (i) => 4 + (i * 92) / (STEPS.length - 1); // where a stop sits on the route, in %
const Y = (i) => (i % 2 ? 34 : 14);
const ROUTE = STEPS.map((_, i) => (i ? `C ${X(i - 0.5)} ${Y(i - 1)} ${X(i - 0.5)} ${Y(i)} ${X(i)} ${Y(i)}` : `M ${X(0)} ${Y(0)}`)).join(' ');

/** The end of the page: a pinned film made of blocks, played by the scroll, and a guided tour of
    how a project runs that takes place inside it. `tourCall` goes up when the tour is asked for. */
export default function Finale({ tourCall }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const openingRef = useRef(null);
  const closingRef = useRef(null);
  const nextRef = useRef(null);
  const startRef = useRef(null);
  const finale = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | failed
  const [count, setCount] = useState(0);
  const [stop, setStop] = useState(null); // which step of the tour, if any

  useEffect(() => {
    const section = sectionRef.current;
    let gone = false;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      import('../three/finale')
        .then(({ createFinale }) => (gone ? null : createFinale(canvasRef.current, {
          section,
          opening: openingRef.current,
          closing: closingRef.current,
          reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: (info) => { if (!gone) { setCount(info.count); setState('ready'); } },
          onLeave: () => { if (!gone) setStop(null); },
        })))
        .then((made) => {
          if (!made) return;
          if (gone) { made.dispose(); return; }
          finale.current = made;
          if (import.meta.env.DEV) window.__finale = made;
        })
        .catch((err) => {
          console.warn('The closing scene is unavailable.', err);
          if (!gone) setState('failed');
        });
    }, { rootMargin: '1200px' });
    io.observe(section);
    return () => { gone = true; io.disconnect(); finale.current?.dispose(); finale.current = null; };
  }, []);

  const go = (next) => {
    if (next === stop) return;
    setStop(next);
    finale.current?.tour(next);
  };
  const open = stop !== null;
  const left = useRef(false); // the visitor ended the tour here, so focus goes back where it began
  useEffect(() => {
    if (open) nextRef.current?.focus({ preventScroll: true });
    else if (left.current) startRef.current?.focus({ preventScroll: true });
    left.current = false;
  }, [open]);
  const end = () => { left.current = true; go(null); };

  // asked for from elsewhere on the page: jump to the end, let the film catch up, then set off
  useEffect(() => {
    if (!tourCall) return undefined;
    const section = sectionRef.current;
    if (state === 'failed') { section.scrollIntoView(); return undefined; }
    window.scrollTo({ top: section.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: 'instant' });
    if (state !== 'ready') return undefined;
    const id = setTimeout(() => { setStop(0); finale.current?.tour(0); }, 900);
    return () => clearTimeout(id);
  }, [tourCall, state]);

  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'ArrowRight' && stop < STEPS.length - 1) go(stop + 1);
    else if (e.key === 'ArrowLeft' && stop > 0) go(stop - 1);
    else if (e.key === 'Escape') end();
  };

  if (state === 'failed') { // without WebGL the film is dropped and the tour becomes a list
    return (
      <section ref={sectionRef} id="finale" className="steps tone-night" data-tone="night" aria-labelledby="steps-title">
        <h2 id="steps-title">How a project runs</h2>
        <ol>{STEPS.map((s) => <li key={s.stop}><h3>{s.title}</h3><p>{s.body}</p></li>)}</ol>
      </section>
    );
  }

  const last = stop === STEPS.length - 1;
  return (
    <section ref={sectionRef} id="finale" className="finale tone-night" data-tone="night" data-scene={state} data-tour={open} aria-labelledby="finale-title" onKeyDown={onKey}>
      <div className="finale-pin">
        <canvas ref={canvasRef} aria-hidden="true" />
        <div ref={openingRef} className="finale-opening">
          <h2 id="finale-title">Some pages should be hard to scroll past</h2>
          <p>This is {count ? count.toLocaleString('en') : 'thousands of'} blocks, drawn live in your browser with Three.js, GLSL shaders and GSAP. Keep scrolling and fly through them.</p>
        </div>
        <div ref={closingRef} className="finale-closing">
          <p>Push the letters around, or see what working with me is like.</p>
          <div className="actions">
            <button ref={startRef} type="button" className="btn solid" onClick={() => go(0)}>See how a project runs</button>
            <button type="button" className="btn line" onClick={() => finale.current?.knock()}>Knock it down</button>
          </div>
        </div>

        {open && (
          <div className="tour" role="region" aria-label="How a project runs">
            <div className="tour-words" key={stop} aria-live="polite">
              <p className="tour-count">Step {stop + 1} of {STEPS.length}</p>
              <h3>{STEPS[stop].title}</h3>
              <p>{STEPS[stop].body}</p>
            </div>
            <div className="actions">
              {last
                ? <a ref={nextRef} className="btn solid" href="#contact" onClick={() => go(null)}>Start a project</a>
                : <button ref={nextRef} type="button" className="btn solid" onClick={() => go(stop + 1)}>Next step</button>}
              {stop > 0 && <button type="button" className="btn line" onClick={() => go(stop - 1)}>Back</button>}
              <button type="button" className="btn plain" onClick={end}>End tour</button>
            </div>
            <nav className="route" aria-label="Steps">
              <svg viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
                <path d={ROUTE} />
              </svg>
              <svg className="done" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true" style={{ clipPath: `inset(-10px ${100 - X(stop)}% -10px 0)` }}>
                <path d={ROUTE} />
              </svg>
              {STEPS.map((s, i) => (
                <button key={s.stop} type="button" style={{ left: `${X(i)}%`, top: Y(i) }} data-been={i <= stop} aria-current={i === stop ? 'step' : undefined} onClick={() => go(i)}>
                  <i>{i + 1}</i><span>{s.stop}</span>
                </button>
              ))}
            </nav>
          </div>
        )}
      </div>
    </section>
  );
}
