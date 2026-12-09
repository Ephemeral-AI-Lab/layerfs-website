// Site navigation, shared by the header and the footer. Each page has its own folder under
// src/components and a route under src/pages.
//
// RELEASE: VERSION is the one place the site's release number is set. PREVIOUS is the
// prior stable release; ReleaseNote.astro shows a pre-release banner only while VERSION
// contains '-rc'.
export const VERSION = 'v2.0.0';
export const PREVIOUS = 'v1.1.0';
export const GITHUB = 'https://github.com/Ephemeral-AI-Lab/layerfs';
// Pinned upstream tag for 2.0 docs and architecture links; switch to v2.0.0 when tagged upstream.
export const TAG = 'v2.0.0-rc.2';
// The version badge and Releases links open the site's changelog at /releases/.
export const RELEASES = '/releases/';

// `short` is the label between 768px and 1024px, where the full one doesn't fit.
export const pages: { label: string; short?: string; href: string }[] = [
  { label: 'Docs', href: '/docs/' },
  { label: 'Plugins', href: '/plugins/' },
  { label: 'Architecture', short: 'Arch', href: '/architecture/' },
  { label: 'Benchmarks', short: 'Bench', href: '/benchmarks/' },
  { label: 'Blog', href: '/blog/' },
];
