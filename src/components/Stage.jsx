import { useEffect, useRef, useState } from 'react';
import { PROJECTS } from '../content';

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* The chapters the machine plays through. `hold` is how many extra screens each stays pinned. */
const CHAPTERS = [
  { id: 'layers', tone: 'night', hold: 1.1, side: 'left', title: 'Full stack, taken literally', body: 'An app is layers: the screen you touch, the rules behind it, the records underneath. They are often built by different people. I build all of them, so they fit. Follow one sale down through mine.' },
  { id: 'interface', tone: 'lavender', hold: 1.2, side: 'right', title: 'The part people touch', body: 'React and Next.js on the web, React Native on phones, Electron on the desktop. This screen comes from OsaTech, my point of sale for shops in Pakistan, where a cashier has to finish a bill without thinking about the software.' },
  { id: 'api', tone: 'yellow', hold: 1.1, side: 'left', title: 'The rules behind the tap', body: 'Node.js and TypeScript decide who may do what. Logins, roles and rate limits are checked on the server, and every sale carries its own key, so one sent twice is still saved once.' },
  { id: 'database', tone: 'teal', hold: 1.2, side: 'right', title: 'The record that has to be right', body: 'PostgreSQL, MongoDB or SQLite, depending on the job. Money is stored in whole paisas so it never rounds wrong, and sales made offline wait in line until the connection is back.' },
  { id: 'security', tone: 'crimson', hold: 1.4, side: 'left', title: 'Then I try to break it', body: 'Before anything ships I go back through every layer looking for a way in: scripts slipped into a form, one user reading another’s records, a missing rate limit, a weak certificate. Finding it first is cheaper for everyone.' },
  { id: 'devices', tone: 'paper', hold: 0.9, side: 'right', title: 'Then it ships, on every screen', body: 'Put the layers back together and you have a product: a desktop till, a website and a phone app sharing one set of records.' },
];

export default function Stage() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const slotRef = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | failed

  useEffect(() => {
    const stage = stageRef.current;
    const pins = [...stage.querySelectorAll('[data-pin]')];
    const jobs = [...stage.querySelectorAll('[data-job]')];
    const backdrops = [...stage.querySelectorAll('[data-tone]')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let machine = null;
    let gone = false;
    let raf = 0;

    const update = () => {
      raf = 0;
      const scrolled = -stage.getBoundingClientRect().top;
      const screen = pins[0].offsetHeight;
      const narrow = innerWidth < 900 || innerWidth / innerHeight < 1.05;

      let index = 0;
      pins.forEach((pin, i) => { if (scrolled >= pin.parentElement.offsetTop) index = i; });
      const section = pins[index].parentElement;
      const into = scrolled - section.offsetTop;
      const pinned = section.offsetHeight - screen;
      const hold = clamp(into / pinned);
      const travel = clamp((into - pinned) / screen);
      pins.forEach((pin, i) => {
        if (i === 0) return; // the hero's words are part of the set and scroll off with it
        pin.style.opacity = i === index ? 1 - smooth(0.02, narrow ? 0.2 : 0.3, travel) : i === index + 1 ? smooth(narrow ? 0.8 : 0.66, 1, travel) : 0;
      });

      // the project whose words sit on the focus line has the front of the deck
      const focus = innerHeight * (narrow ? 0.72 : 0.5);
      const mids = jobs.map((j) => { const r = j.getBoundingClientRect(); return r.top + r.height / 2 - focus; });
      let card = 0;
      for (let i = 0; i < mids.length - 1; i++) if (mids[i + 1] <= 0) card = i + 1; else { card = i + clamp(-mids[i] / (mids[i + 1] - mids[i])); break; }
      jobs.forEach((j, i) => {
        const away = Math.abs(mids[i]) / innerHeight;
        j.style.opacity = narrow ? 1 - smooth(0.1, 0.24, away) : 1 - 0.88 * smooth(0.14, 0.4, away);
      });

      if (reduced) machine?.setProgress(index + (travel > 0.5 ? 1.25 : 0.25), Math.round(card));
      else machine?.setProgress(index + hold / 2 + travel / 2, card);

      const behind = backdrops.filter((s) => s.getBoundingClientRect().top <= innerHeight * 0.5).at(-1);
      if (behind) machine?.setBackdrop(getComputedStyle(behind).backgroundColor);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };

    /* tell the scene how much room the headline leaves it */
    const measure = () => {
      const view = canvasRef.current.getBoundingClientRect();
      const hero = pins[0].getBoundingClientRect();
      const r = slotRef.current.getBoundingClientRect();
      machine?.setSlot({
        cx: (r.left + r.width / 2) / view.width,
        cy: (r.top - hero.top + r.height / 2) / view.height - (innerWidth < 900 ? 0.025 : 0),
        fw: r.width / view.width,
        fh: r.height / view.height,
      });
    };
    const onResize = () => { measure(); queue(); };

    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', onResize);

    import('../three/machine')
      .then(({ createMachine }) => (gone ? null : createMachine(canvasRef.current, {
        reduced,
        covers: PROJECTS.map((p) => `/work/${p.image}.webp`),
        laptop: '/work/osatech.webp',
        onReady: () => { if (!gone) setState('ready'); },
      })))
      .then((made) => {
        if (!made) return;
        if (gone) { made.dispose(); return; }
        machine = made;
        if (import.meta.env.DEV) window.__machine = made;
        measure();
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
      window.removeEventListener('resize', onResize);
      machine?.dispose();
    };
  }, []);

  return (
    <div ref={stageRef} className="stage" data-scene={state}>
      <div className="track" aria-hidden="true"><canvas ref={canvasRef} className="canvas" /></div>

      <section id="top" className="chapter tone-plum" data-tone="plum" style={{ '--hold': 0.35 }}>
        <div data-pin className="pin hero">
          <h1 className="hero-title">
            <span className="fit fit-name"><span>Munib</span> <span>Ahmad</span></span>
            <span ref={slotRef} className="hero-slot" aria-hidden="true">
              {state === 'failed' && <img src="/machine.webp" alt="" />}
            </span>
            <span className="fit fit-does"><span>builds the</span> <span>whole stack</span></span>
          </h1>
          <div className="hero-foot">
            <p>Full-stack engineer and security researcher in Pakistan. I design, build, test and ship complete products on my own, from the database to the screen in someone’s hand.</p>
            <div className="actions">
              <a className="btn solid" href="#work">See my work</a>
              <a className="btn line" href="#contact">Start a project</a>
            </div>
          </div>
        </div>
      </section>

      {CHAPTERS.map((c) => (
        <section key={c.id} id={c.id} className={`chapter tone-${c.tone}`} data-tone={c.tone} style={{ '--hold': c.hold }}>
          <div data-pin className={`pin ${c.side}`}>
            <div className="copy">
              <h2>{c.title}</h2>
              <p>{c.body}</p>
            </div>
          </div>
        </section>
      ))}

      <section id="work" data-solid className="work tone-paper" data-tone="paper" aria-labelledby="work-title">
        <h2 id="work-title" className="work-title">Work</h2>
        {PROJECTS.map((p) => (
          <article key={p.name} data-job className="job">
            <h3>{p.name}</h3>
            {state === 'failed' && <img src={`/work/${p.image}.webp`} alt="" width="1280" height="752" loading="lazy" />}
            <p>{p.about}</p>
            <p className="built">{p.built}</p>
            {p.href && <a className="text-link" href={p.href} target="_blank" rel="noreferrer">{p.link}</a>}
          </article>
        ))}
      </section>
    </div>
  );
}

