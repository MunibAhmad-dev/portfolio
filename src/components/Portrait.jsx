import { useEffect, useRef, useState } from 'react';

/** Munib's portrait in points. Without WebGL it is simply the photograph. */
export default function Portrait() {
  const trackRef = useRef(null);
  const canvasRef = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | failed

  useEffect(() => {
    let gone = false;
    let portrait = null;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      import('../three/portrait')
        .then(({ createPortrait }) => (gone ? null : createPortrait(canvasRef.current, {
          track: trackRef.current,
          reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: () => { if (!gone) setState('ready'); },
        })))
        .then((made) => {
          if (!made) return;
          if (gone) { made.dispose(); return; }
          portrait = made;
          if (import.meta.env.DEV) window.__portrait = made;
        })
        .catch((err) => {
          console.warn('The portrait in points is unavailable, showing the photograph.', err);
          if (!gone) setState('failed');
        });
    }, { rootMargin: '1400px' });
    io.observe(trackRef.current);
    return () => { gone = true; io.disconnect(); portrait?.dispose(); };
  }, []);

  return (
    <div ref={trackRef} className="face" data-scene={state}>
      {state === 'failed'
        ? <img className="portrait" src="/munib.webp" width="900" height="1107" alt="Munib Ahmad" />
        : <canvas ref={canvasRef} role="img" aria-label="Portrait of Munib Ahmad, drawn in thousands of points" />}
    </div>
  );
}
