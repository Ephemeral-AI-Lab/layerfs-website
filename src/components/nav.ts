// Site navigation, shared by the header and the footer. Each page has its own folder under
// src/components and a route under src/pages.
//
// RELEASE: VERSION is the one place the site's release number is set. The SDK pages describe
// the JavaScript packages of #428 (@layerfs/agent, @layerfs/backend, @layerfs/runtime and the
// `layerfs` command), first released in v1.1.0. While VERSION equals SDK_BEFORE those pages
// say they describe the next release (docs/ReleaseNote.astro).
export const VERSION = 'v1.1.0';
// The last release with the single package @layerfs/sdk. The SDK overview's "Coming from"
// section compares the packages with it; it stays v1.0.0.
export const SDK_BEFORE = 'v1.0.0';
// True while VERSION has not moved past SDK_BEFORE: the packages are not released yet.
export const UNRELEASED = VERSION === SDK_BEFORE;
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
