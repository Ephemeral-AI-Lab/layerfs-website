// Site navigation, shared by the header and the footer. Each page has its own folder under
// src/components and a route under src/pages.
export const VERSION = 'v1.0.0';
export const RELEASES = '/releases/';
export const GITHUB = 'https://github.com/Ephemeral-AI-Lab/layerfs';

// `short` is the label between 768px and 1024px, where the full one doesn't fit.
export const pages: { label: string; short?: string; href: string }[] = [
  { label: 'Docs', href: '/docs/' },
  { label: 'Architecture', short: 'Arch', href: '/architecture/' },
  { label: 'Benchmarks', short: 'Bench', href: '/benchmarks/' },
  { label: 'Blog', href: '/blog/' },
];
