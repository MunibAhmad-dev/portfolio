// All the words and links on the page that are likely to change live here.

export const ME = {
  name: 'Munib Ahmad',
  email: 'munibahmad4735@gmail.com',
  phone: '+92 317 4441538',
  resume: '/Munib-Ahmad-CV.pdf',
  github: 'https://github.com/MunibAhmad-dev',
  linkedin: 'https://www.linkedin.com/in/munibahmadvfx',
  instagram: 'https://www.instagram.com/munibahmadvfx',
  bugcrowd: 'https://bugcrowd.com/h/munibahmadvfx',
  hackerone: 'https://hackerone.com/anonvfx?type=user',
  fiverr: 'https://www.fiverr.com/munibahmadvfx',
  imdb: 'https://www.imdb.com/name/nm13946869/',
  // Where the contact form sends messages. Left empty, the form opens WhatsApp or email instead,
  // with the message already written.
  form: 'https://formspree.io/f/xeakrozn',
};

/** In deck order. `image` is /work/<image>.webp; leave `href` out when there is nothing live. */
export const PROJECTS = [
  {
    name: 'OsaTech', image: 'osatech', href: 'https://osatech.cloud', link: 'Visit osatech.cloud',
    about: 'Billing, stock and customer credit for shops in Pakistan. The desktop till keeps selling when the internet drops and syncs when it returns.',
    built: 'Electron, React, React Native, Node.js, TypeScript',
  },
  {
    name: 'Baitul Jamal', image: 'baituljamal', href: 'https://baituljamal.com', link: 'Visit baituljamal.com',
    about: 'An online store for a carpet and furnishings shop in Timergara. Customers search in English or Urdu names, pay cash on delivery and track the order.',
    built: 'React, Node.js, Express',
  },
  {
    name: 'Restaurant POS', image: 'restaurant',
    about: 'An offline till for restaurants, with orders, stock, expenses, customer loans and profit reports in one Windows app.',
    built: 'Electron, React, SQLite',
  },
  {
    name: 'Tailor shop POS', image: 'tailor',
    about: 'Takes a tailor from measurements to delivery: saved customer sizes, order status, advance payments and printed slips.',
    built: 'Electron, React, SQLite',
  },
  {
    name: 'Mercy College', image: 'mercy', href: 'https://mercy-college.vercel.app', link: 'Visit the college site',
    about: 'A website for a nursing college in Timergara, with courses, faculty, online applications and an admin area.',
    built: 'JavaScript, HTML, CSS',
  },
  {
    name: 'NauraCare', image: 'nauracare',
    about: 'A hospital platform where patients book doctors, and staff manage appointments, records and billing by role.',
    built: 'React, Node.js, MongoDB, Stripe',
  },
  {
    name: 'GenAxis', image: 'genaxis',
    about: 'An AI toolkit for writing content, generating images and removing backgrounds, with accounts and paid plans.',
    built: 'PostgreSQL, Express, React, Node.js, Gemini, Clerk',
  },
  {
    name: 'Vante & Co.', image: 'vante',
    about: 'A fashion store with collections, product recommendations, a cart and card checkout.',
    built: 'React, Node.js, Stripe, Redis',
  },
  {
    name: 'SpenDix', image: 'spendix',
    about: 'Tracks income and spending, then shows where the money goes with charts and reports.',
    built: 'React, Node.js, Chart.js, Firebase',
  },
  {
    name: 'NexText', image: 'nextext',
    about: 'Real-time chat with presence, shared media and deletable messages.',
    built: 'React, Socket.IO, MongoDB',
  },
  {
    name: 'Blogni', image: 'blogni',
    about: 'A blogging platform with an AI writing assistant and an admin dashboard.',
    built: 'Next.js, Gemini, Clerk, Redis',
  },
  {
    name: 'JobQue', image: 'jobque',
    about: 'A job board for both sides: people search and apply, recruiters post roles and track candidates.',
    built: 'Next.js, PostgreSQL, Redis',
  },
  {
    name: 'Eattoo', image: 'eattoo',
    about: 'Food ordering with a menu, basket, online payment and order tracking.',
    built: 'React, Redux, Mapbox, Stripe',
  },
];

export const OPEN_SOURCE = [
  { name: 'ReconX', href: 'https://github.com/MunibAhmad-dev/ReconX-Mobile-Security-Assessment-Toolkit', about: 'A Flutter app for authorized security checks: DNS, TLS certificates and HTTP headers from your phone.' },
  { name: 'Mi Agente', href: 'https://github.com/MunibAhmad-dev/mi-agente', about: 'An AI agent that can use a desktop, its files and a browser, built on LibreChat.' },
  { name: 'Sportz', href: 'https://github.com/MunibAhmad-dev/sportz-websockets', about: 'Live match commentary over WebSockets, with heartbeats, backpressure and message validation.' },
];

export const TOOLS = [
  { layer: 'Interface', tone: 'lavender', list: ['React', 'Next.js', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'GSAP', 'Three.js', 'React Three Fiber', 'WordPress', 'WooCommerce'] },
  { layer: 'Phone and desktop', tone: 'paper', list: ['React Native', 'Flutter', 'Dart', 'Electron', 'Offline licensing'] },
  { layer: 'API', tone: 'yellow', list: ['Node.js', 'Express', 'REST', 'JWT', 'Clerk', 'Zod', 'WebSockets', 'Resend'] },
  { layer: 'Database', tone: 'teal', list: ['PostgreSQL', 'MongoDB', 'SQLite', 'Supabase', 'Prisma'] },
  { layer: 'Security', tone: 'crimson', list: ['Burp Suite', 'OWASP ZAP', 'Nmap', 'Wireshark', 'Semgrep', 'Postman', 'OWASP Top 10', 'Source code review', 'TLS and header checks'] },
  { layer: 'Servers and code', tone: 'night', list: ['Linux', 'Docker', 'Nginx', 'Certbot', 'Vercel', 'Git', 'Bash', 'PowerShell', 'C', 'C++', 'Java', 'Python', 'Pandas', 'OpenCV', 'Claude Code'] },
  { layer: 'Visual effects', tone: 'plum', list: ['After Effects', 'Nuke', 'Mocha Pro', 'Silhouette', 'Premiere Pro', 'Photoshop', 'Blender', 'Rotoscoping', 'Matchmoving', 'Compositing'] },
];

/** How a project runs, in the order of the tour's pictures (src/three/icons.js). */
export const STEPS = [
  { stop: 'Your idea', title: 'You send me the project', body: 'A few lines are enough: what it is, who will use it, and anything you already have, like a sketch, an old site or an app you like.' },
  { stop: 'Discussion', title: 'We talk it through', body: 'On a call or in chat. I ask what the software has to do on a normal working day, what matters most, and what your budget and deadline are.' },
  { stop: 'Requirements', title: 'We agree it in writing', body: 'You get a list of every screen and feature, with the price and dates. Building starts once you have said yes to it.' },
  { stop: 'Build', title: 'I start building', body: 'Database first, then the rules, then the screens. One person does all of it, so nothing gets lost being handed from one team to the next.' },
  { stop: 'Feedback', title: 'You see it as it grows', body: 'I send working versions along the way, not only pictures. You try them, tell me what feels wrong, and I change it while it is still easy to change.' },
  { stop: 'Delivery', title: 'It goes live', body: 'I test it, put it online or on your machines, and show you how to run it.' },
  { stop: 'Revisions', title: 'If it’s not right, I fix it', body: 'Use it for real. Anything that doesn’t match what we agreed, I put right.' },
];

export const HISTORY = [
  { when: 'Dec 2025 to now', what: 'Backend developer, Softnetic Labs', note: 'REST APIs, sign-in and role-based access for client products, on Prisma, MongoDB and SQL.' },
  { when: '2023 to now', what: 'Freelance full-stack engineer', note: 'Fiverr Level 2 seller and direct clients. Point-of-sale systems, online stores, SaaS products, and an app taken through App Store review for a client in Romania.' },
  { when: '2025', what: 'B.Sc. Computer Science', note: 'University of Engineering and Technology (UET).' },
  { when: '2024', what: 'MERN stack certificate', note: 'Nexusberry Academy.' },
];
