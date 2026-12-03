// Site-wide settings. [[c:...]] = not yet confirmed (shows cyan).
module.exports = {
  name: 'From Sparks',
  strapline: 'Bespoke timber catios & aviaries',
  email: 'tsjprints+catio@gmail.com',
  origin: 'https://lomtom3.github.io',
  description: 'Bespoke timber catios and aviaries, made to fit your home and garden from one modular panel system.',
  launch: '[[c:Coming 2027]]',
  // Current lead time = 3x the longest material lead time, minimum 4 weeks (see the costing sheet, Inputs tab).
  // Update these when the queue changes; 'updated' shows on the site so customers see it's current.
  // Ordering. paymentLink: paste your Stripe / SumUp / PayPal payment link here once set up ('' = shows the email fallback).
  order: { depositPercent: 50, adminFee: '[[c:£200]]', paymentLink: '' },
  leadTime: { weeks: 4, glassWeeks: 6, updated: 'December 2026' },
  nav: [
    { title: 'Home', href: '/', key: 'index' },
    { title: 'Catios', href: '/catios/', key: 'catios' },
    { title: 'Aviaries', href: '/aviaries/', key: 'aviaries' },
    { title: 'Building types', href: '/building-types/', key: 'building-types' },
    { title: 'Design yours', href: '/design/', key: 'design' },
    { title: 'How it works', href: '/how-it-works/', key: 'how-it-works' },
    { title: 'Options', href: '/options/', key: 'options' },
    { title: 'Build diary', href: '/diary/', key: 'diary' },
    { title: 'Gallery', href: '/gallery/', key: 'gallery' },
    { title: 'About', href: '/about/', key: 'about' },
    { title: 'Guides & FAQ', href: '/guides/', key: 'guides' },
    { title: 'Contact', href: '/contact/', key: 'contact' },
    { title: 'Order', href: '/order/', key: 'order' },
  ],
};
