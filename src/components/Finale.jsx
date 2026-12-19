import { useEffect, useRef, useState } from 'react';

/** The end of the page: a pinned film made of blocks, played by the scroll. */
export default function Finale() {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const openingRef = useRef(null);
  const closingRef = useRef(null);
  const finale = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | failed
  const [count, setCount] = useState(0);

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

  if (state === 'failed') return null; // it is only a film; without WebGL the page ends at contact

  return (
    <section ref={sectionRef} id="finale" className="finale tone-night" data-tone="night" data-scene={state} aria-labelledby="finale-title">
      <div className="finale-pin">
        <canvas ref={canvasRef} aria-hidden="true" />
        <div ref={openingRef} className="finale-opening">
          <h2 id="finale-title">Some pages should be hard to scroll past</h2>
          <p>This is {count ? count.toLocaleString('en') : 'thousands of'} blocks, drawn live in your browser with Three.js, GLSL shaders and GSAP. Keep scrolling and fly through them.</p>
        </div>
        <div ref={closingRef} className="finale-closing">
          <p>Push the letters around, or take them apart.</p>
          <div className="actions">
            <button type="button" className="btn solid" onClick={() => finale.current?.knock()}>Knock it down</button>
            <a className="btn line" href="#contact">Start a project</a>
          </div>
        </div>
      </div>
    </section>
  );
}
