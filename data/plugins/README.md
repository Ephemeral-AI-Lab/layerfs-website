# Plugin listings

A copy of `plugins/` in the LayerFS repository: one folder per listed plugin, read by the
`/plugins/` pages at build time. Do not edit listings here.

Every listing has the same four files, all required:

```
<id>/
  plugin.json   about (name, summary, authors, license, repository, platforms, builds-on),
                tags (1 to 6) and versions, newest first; each version pins the plugin
                commit and the LayerFS release and commit it was tested with
  README.md     the display page, from ## headings down (the page shows the name)
  install.md    the install prompt; {{version}}, {{commit}}, {{layerfs.version}},
                {{layerfs.commit}} and {{repository}} are filled in per version by the site
  logo.svg      or logo.png, square, under 64 KB
```

Authors follow `docs/plugins/README.md` in the LayerFS repository: copy `docs/plugins/template/` to
`plugins/<id>/` in their fork, fill in the four files and open a pull request, which comes
from their fork under their name. A new version is a pull request adding it to the top of
`versions`.

The rules are `rules()` in `src/components/plugins/schema.ts`; the build fails on a listing
that breaks one, naming it.
