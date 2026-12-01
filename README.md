# Taggor for Framer

The Framer plugin of [Taggor](https://taggor.dev/). It connects a Framer site to a Taggor site:

- installs and removes the site's Taggor snippet through Framer's custom code, at the end of `<body>` of
  every published page;
- inserts a Taggor component on the canvas as a code component, by its tag and attributes;
- holds only the site's two public site keys (production and staging). No server, no API key, no password.

The plugin owns the code file `TaggorComponent.tsx` in the Framer project: inserting a component replaces a
copy that differs from the plugin's current version, so edits to that file are lost.

Install it from the Framer Marketplace. The guide is at <https://taggor.dev/docs/platforms/framer/>.

## Build

Requires Node.js 24 or later.

```bash
npm install
npm run build   # the plugin, in dist/plugin
npm run pack    # dist/plugin.zip
```

## Support

contact@taggor.dev

## License

MIT, see [LICENSE](LICENSE).
