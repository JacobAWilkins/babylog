# Dependency security review · Phase 1B

## Upgrade decision before implementation

The npm baseline at b689217 flags Vite 5.4.21 and includes a critical development server advisory. The affected range extends through 6.4.5. Use Vite 7.3.8, the first patched 7.x for the full set, instead of npm's suggested Vite 8. See [upstream release](https://github.com/vitejs/vite/releases/tag/v7.3.8), [Vite 6 migration](https://v6.vite.dev/guide/migration) and [Vite 7 migration](https://v7.vite.dev/guide/migration).

This is a build-tool major upgrade. The installed React plugin 4.7.0 accepts Vite 7 and Node 24 satisfies its runtime requirements. The committed configuration uses ESM, plain CSS and the React plugin without SSR, Sass, custom middleware or legacy plugins. Preserve Vite 5's JS targets explicitly because Vite 7 changes browser defaults. Check the peer tree, clean build, local dev server and tests. A build alone cannot verify every browser. Do not expose the dev server to the network.

Keep Jest 29 for this pass. parse5 8.1.1 is ESM and outside jsdom 20's 7.x range. Forcing it beneath the CommonJS test environment could break test startup. Plan a separate coordinated jsdom/Jest migration, checking DOM parsing, timers and snapshots. Do not downgrade Jest based on the automatic audit suggestion.
