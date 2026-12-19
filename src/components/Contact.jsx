/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react';
import { ME } from '../content';

const EMAIL = /^\S+@\S+\.\S+$/;
const CHECKS = {
  name: (v) => (v.trim() ? '' : 'Enter your name.'),
  email: (v) => (EMAIL.test(v.trim()) ? '' : 'Enter an email address I can reply to, like name@example.com.'),
  message: (v) => (v.trim().length >= 10 ? '' : 'Write at least a sentence about what you need.'),
};

/** Writing the message puts the machine back together: each finished field closes a layer. */
export default function Contact({ onTour }) {
  const canvasRef = useRef(null);
  const machine = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | sent | failed

  useEffect(() => {
    const canvas = canvasRef.current;
    let gone = false;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      import('../three/machine')
        .then(({ createMachine }) => (gone ? null : createMachine(canvas, {
          solo: true,
          reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: () => { canvas.dataset.ready = 'yes'; },
        })))
        .then((made) => {
          if (!made) return;
          if (gone) { made.dispose(); return; }
          machine.current = made;
          made.setBackdrop('#7d1773');
          if (import.meta.env.DEV) window.__contact = made;
        })
        .catch(() => {});
    }, { rootMargin: '500px' });
    io.observe(canvas);
    return () => { gone = true; io.disconnect(); machine.current?.dispose(); machine.current = null; };
  }, []);

  const sent = status === 'sent';
  useEffect(() => {
    const done = (k) => sent || !CHECKS[k](form[k]);
    machine.current?.setLocks(done('name'), done('email'), done('message'));
  }, [form, sent]);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((x) => ({ ...x, [name]: CHECKS[name](value) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = Object.fromEntries(Object.keys(CHECKS).map((k) => [k, CHECKS[k](form[k])]));
    setErrors(found);
    const first = Object.keys(found).find((k) => found[k]);
    if (first) { e.target.elements[first].focus(); return; }
    setStatus('sending');
    try {
      const res = await fetch(ME.form, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(`Form service answered ${res.status}`);
      setStatus('sent');
      machine.current?.celebrate();
    } catch {
      setStatus('failed');
    }
  };

  const field = (name, label, props, Tag = 'input') => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <Tag id={name} name={name} value={form[name]} onChange={change} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined} {...props} />
      {errors[name] && <p className="error" id={`${name}-error`}>{errors[name]}</p>}
    </div>
  );

  return (
    <section id="contact" className="contact tone-plum" data-tone="plum" aria-labelledby="contact-title">
      <h2 id="contact-title">Tell me what you need built</h2>
      <p className="contact-tour">First time hiring a developer? <button type="button" onClick={onTour}>See how a project runs</button></p>
      <div className="contact-grid">
        <div className="contact-machine"><canvas ref={canvasRef} aria-hidden="true" /></div>
        {sent ? (
          <div className="sent" role="status">
            <h3>Message sent</h3>
            <p>Thanks, {form.name.trim()}. I’ll reply to {form.email.trim()}, usually within a day.</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            {field('name', 'Your name', { autoComplete: 'name' })}
            {field('email', 'Your email', { type: 'email', autoComplete: 'email' })}
            {field('message', 'What are you building?', { rows: 4 }, 'textarea')}
            <button className="btn solid" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending' : 'Send message'}</button>
            {status === 'failed' && <p className="error" role="alert">The message didn’t send. Check your connection and try again, or email me at <a href={`mailto:${ME.email}`}>{ME.email}</a>.</p>}
          </form>
        )}
      </div>
      <footer>
        <a href={`mailto:${ME.email}`}>{ME.email}</a>
        <a href={`tel:${ME.phone.replace(/\s/g, '')}`}>{ME.phone}</a>
        <a href={ME.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={ME.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <a href={ME.bugcrowd} target="_blank" rel="noreferrer">Bugcrowd</a>
        <a href={ME.hackerone} target="_blank" rel="noreferrer">HackerOne</a>
        <a href={ME.instagram} target="_blank" rel="noreferrer">Instagram</a>
      </footer>
    </section>
  );
}
