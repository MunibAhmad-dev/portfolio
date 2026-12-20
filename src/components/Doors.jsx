import { SERVICES } from '../services';
import { Go } from './Go';

/** Six doors off the home page. Each shows a still of the 3D place behind it. */
export default function Doors() {
  return (
    <section id="services" className="doors tone-paper" data-tone="paper" aria-labelledby="doors-title">
      <h2 id="doors-title">Six things I build, six places to look around</h2>
      <ul>
        {SERVICES.map((s) => (
          <li key={s.id}>
            <Go to={`/${s.id}`} className={`door tone-${s.tone}`}>
              <img src={`/services/${s.id}.webp`} alt="" width="900" height="700" loading="lazy" />
              <h3>{s.menu}</h3>
              <p>{s.note}</p>
            </Go>
          </li>
        ))}
      </ul>
    </section>
  );
}
