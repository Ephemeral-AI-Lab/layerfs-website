// plugins.layerfs.ai: sends every request to the same page under layerfs.ai/plugins/, keeping
// the path and query (plugins.layerfs.ai/dsh-layerfs/ → layerfs.ai/plugins/dsh-layerfs/).
// 302, not 301: browsers cache a 301 for good, which would get in the way if this name ever
// serves pages of its own.
export const TARGET = 'https://layerfs.ai/plugins';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    return Response.redirect(`${TARGET}${url.pathname}${url.search}`, 302);
  },
};
