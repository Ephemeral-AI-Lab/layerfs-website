// Site navigation, shared by the header and the footer. Each page has its own folder under
// src/components and a route under src/pages.
export const VERSION = 'v1.0.0';
export const GITHUB = 'https://github.com/Ephemeral-AI-Lab/layerfs';
// The version badge and Releases links open this version's release notes on GitHub; the
// site's own /releases/ page stays a placeholder until it is designed.
export const RELEASES = `${GITHUB}/releases/tag/${VERSION}`;

// `short` is the label between 768px and 1024px, where the full one doesn't fit.
export const pages: { label: string; short?: string; href: string }[] = [
  { label: 'Docs', href: '/docs/' },
  { label: 'Plugins', href: '/plugins/' },
  { label: 'Architecture', short: 'Arch', href: '/architecture/' },
  { label: 'Benchmarks', short: 'Bench', href: '/benchmarks/' },
  { label: 'Blog', href: '/blog/' },
];
