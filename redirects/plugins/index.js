// plugins.layerfs.ai: the plugin pages were removed (2026-12-12), so every request goes to the
// home page, layerfs.ai/. 302, not 301: browsers cache a 301 for good, which would get in the
// way if this name ever serves pages of its own.
export const TARGET = 'https://layerfs.ai/';

export default {
  async fetch() {
    return Response.redirect(TARGET, 302);
  },
};
