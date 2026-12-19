// All the words and links on the page that are likely to change live here.

export const ME = {
  name: 'Munib Ahmad',
  email: 'munibahmad4735@gmail.com',
  phone: '+92 317 4441538',
  resume: '/Munib-Ahmad-CV.pdf',
  github: 'https://github.com/MunibAhmad-dev',
  linkedin: 'https://www.linkedin.com/in/munibahmadvfx',
  instagram: 'https://www.instagram.com/munibahmadvfx',
  form: 'https://formspree.io/f/xwpbojaj',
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
  { layer: 'Interface', tone: 'lavender', list: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'React Native', 'Electron', 'Flutter', 'Three.js'] },
  { layer: 'API', tone: 'yellow', list: ['Node.js', 'Express', 'REST', 'JWT', 'Zod', 'WebSockets', 'TanStack Query'] },
  { layer: 'Database', tone: 'teal', list: ['PostgreSQL', 'MongoDB', 'SQLite', 'Supabase', 'Prisma'] },
  { layer: 'Everything else', tone: 'night', list: ['Git', 'Vercel', 'Python', 'Java', 'C++', 'After Effects', 'Claude Code'] },
];

export const HISTORY = [
  { when: 'Dec 2025 to now', what: 'Backend developer, Softnetic Labs', note: 'REST APIs, sign-in and role-based access for client products, on Prisma, MongoDB and SQL.' },
  { when: '2023 to now', what: 'Freelance full-stack engineer', note: 'Fiverr Level 2 seller and direct clients. Point-of-sale systems, online stores, SaaS products, and an app taken through App Store review for a client in Romania.' },
  { when: '2025', what: 'B.Sc. Computer Science', note: 'University of Engineering and Technology (UET).' },
  { when: '2024', what: 'MERN stack certificate', note: 'Nexusberry Academy.' },
];
