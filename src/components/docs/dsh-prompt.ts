// The LayerFS × DSH install prompt: what a coding agent is told to install the dsh-layerfs
// plugin and run its scripted scenarios. Shown on the LayerFS × DSH page's Install box and
// copied by the home page's "Copy to play with LayerFS on DSH" board. It is the plugin
// listing's own install prompt (data/plugins/dsh-layerfs/install.md, copied from the LayerFS
// repository's plugins/dsh-layerfs/), filled in for its newest version, so the two never differ.
import { plugins } from '../plugins/registry';

const dsh = plugins.find((p) => p.id === 'dsh-layerfs');
if (!dsh) throw new Error('dsh-prompt.ts: data/plugins/dsh-layerfs is missing');

export const dshPrompt = dsh.installs[0].prompt;
