import { useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Nav from './components/Nav';
import Stage from './components/Stage';
import Details from './components/Details';
import Contact from './components/Contact';
import Finale from './components/Finale';

export default function App() {
  const [tone, setTone] = useState('plum');
  const [solid, setSolid] = useState(false); // past the pinned stage, text scrolls under the bar
  const [atTop, setAtTop] = useState(true);
  const [tourCall, setTourCall] = useState(0);

  // the bar takes its colour from whichever section is under it
  useEffect(() => {
    const sections = [...document.querySelectorAll('[data-tone]')];
    let raf = 0;
    const read = () => {
      raf = 0;
      const under = sections.filter((s) => s.getBoundingClientRect().top <= 36).at(-1);
      setTone(under?.dataset.tone ?? 'plum');
      const finale = document.getElementById('finale');
      setSolid(document.getElementById('work').getBoundingClientRect().top < 0 && !(finale?.getBoundingClientRect().top <= 2));
      setAtTop(scrollY < innerHeight * 0.4);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(read); };
    window.addEventListener('scroll', queue, { passive: true });
    read();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', queue); };
  }, []);

  return (
    <>
      <a className="skip" href="#work">Skip to my work</a>
      <Nav tone={tone} atTop={atTop} solid={solid} />
      <main>
        <Stage />
        <Details />
        <Contact onTour={() => setTourCall((n) => n + 1)} />
        <Finale tourCall={tourCall} />
      </main>
      <Analytics />
    </>
  );
}
