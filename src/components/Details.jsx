import { HISTORY, OPEN_SOURCE, TOOLS } from '../content';

const REVIEWS = 115;
const FIVE_STAR = 102;

export default function Details() {
  return (
    <>
      <section className="open tone-paper" data-tone="paper" aria-labelledby="open-title">
        <h2 id="open-title">Open source</h2>
        <ul>
          {OPEN_SOURCE.map((o) => (
            <li key={o.name}>
              <a href={o.href} target="_blank" rel="noreferrer">{o.name}</a>
              <p>{o.about}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="about" className="about tone-white" data-tone="white" aria-labelledby="about-title">
        <img className="portrait" src="/munib.webp" width="900" height="1107" alt="Munib Ahmad" loading="lazy" />
        <div className="about-words">
          <h2 id="about-title">One person, start to finish</h2>
          <p className="lead">I like owning a product from the first database table to the installer a shopkeeper double-clicks.</p>
          <p>I have a computer science degree from UET and have freelanced since 2023. The clearest example of how I work is OsaTech: a desktop till, a cloud backend, a web admin and a phone app, each built by me and all reading the same records.</p>
          <p>I also take on VFX compositing, so I care about how things move and how they are lit. This page is those two jobs meeting.</p>
          <ol className="history">
            {HISTORY.map((h) => (
              <li key={h.what}>
                <span className="when">{h.when}</span>
                <div><h3>{h.what}</h3><p>{h.note}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="tools" aria-labelledby="tools-title">
        <h2 id="tools-title" className="sr-only">Tools I use, by layer</h2>
        {TOOLS.map((t) => (
          <div key={t.layer} className={`stratum tone-${t.tone}`} data-tone={t.tone}>
            <h3>{t.layer}</h3>
            <ul>{t.list.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        ))}
      </section>

      <section className="reviews tone-white" data-tone="white" aria-labelledby="reviews-title">
        <div>
          <h2 id="reviews-title">{REVIEWS} Fiverr reviews, {FIVE_STAR} of them five stars</h2>
          <p>That averages 4.9 out of 5, from clients in Germany, Romania, Vietnam and elsewhere, for full-stack builds and VFX compositing.</p>
        </div>
        <div className="tally" role="img" aria-label={`${FIVE_STAR} of ${REVIEWS} reviews gave five stars`}>
          {Array.from({ length: REVIEWS }, (_, i) => <i key={i} className={i < FIVE_STAR ? 'five' : ''} />)}
        </div>
      </section>
    </>
  );
}
