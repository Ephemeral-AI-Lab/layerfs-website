// LayerFS inside other tools, one entry each: the docs sidebar's Integrations folder, the
// cards on /docs/integrations/ and the list on the docs home all read this. An entry without
// `href` has no page yet and shows "soon". `status`: available (used and checked), preview
// (works, partly checked) or planned (no build yet).
export type Integration = {
  id: string;
  name: string; // the partner's name, after "LayerFS ×"
  partner?: { name: string; url: string };
  status: 'available' | 'preview' | 'planned';
  layerfs?: string;
  blurb: string;
  works?: string; // what it runs against
  href?: string;
  // The partner's own mark, unchanged, from public/integrations/. `scale` sizes it against
  // the LayerFS mark so both read the same height (the Pi file has wide margins).
  logo?: { src: string; scale: number };
};

export const integrations: Integration[] = [
  {
    id: 'dsh',
    name: 'DSH',
    partner: { name: 'DeepSeek Harness', url: 'https://github.com/deepseek-ai/deepseek-harness' },
    status: 'preview',
    layerfs: '2.0',
    blurb: 'Machines, Resources, and project sessions in DeepSeek Harness: native logs, per-turn checkpoints, and Files, History, and Workspaces tabs.',
    works: 'LayerFS 2.0 · dsh web',
    href: '/docs/integrations/dsh/',
    logo: { src: '/integrations/dsh.svg', scale: 0.92 },
  },
  {
    id: 'pi',
    name: 'Pi',
    partner: { name: 'Pi', url: 'https://github.com/earendil-works/pi' },
    status: 'preview',
    layerfs: '1.1.0',
    logo: { src: '/integrations/pi.svg', scale: 1.3 },
    blurb: 'Pi on persistent LayerFS projects: worker agents on their own Branches, plus a dashboard.',
    works: 'LayerFS JS SDK 1.1.0 · Linux',
    href: '/plugins/pi-layerfs/',
  },
];

export const STATUS: Record<Integration['status'], { label: string; tone: string }> = {
  available: { label: 'available', tone: 'bg-[#E3F2EA] text-green-text' },
  preview: { label: 'preview', tone: 'bg-blue-pale text-blue' },
  planned: { label: 'planned', tone: 'bg-[#F0EEE8] text-faint' },
};
