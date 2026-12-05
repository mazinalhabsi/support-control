/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import type { OutputBundle, OutputChunk } from 'rollup';
import react from '@vitejs/plugin-react';

/**
 * Lazy routes cost a second round trip: the entry has to run before it asks
 * for the page. This writes a tiny script into index.html that starts that
 * download at once, in parallel with the entry: the landing for a first
 * visit, the app shell and Today for a returning learner. It also preloads
 * the Arabic display font, which the first screen's headings use.
 * The links are absolute and CORS-anonymous, exactly like the ones Vite's own
 * loader adds later, so the browser reuses these downloads instead of repeating them.
 */
function firstScreenPreload(): Plugin {
  return {
    name: 'talaqa-first-screen-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle as OutputBundle | undefined;
        if (!bundle) return html;
        const chunks = Object.values(bundle).filter((c): c is OutputChunk => c.type === 'chunk');
        const entry = chunks.find((c) => c.isEntry);
        const inEntry = new Set<string>();
        const mark = (c: OutputChunk) => {
          if (inEntry.has(c.fileName)) return;
          inEntry.add(c.fileName);
          c.imports.forEach((i) => bundle[i]?.type === 'chunk' && mark(bundle[i] as OutputChunk));
        };
        if (entry) mark(entry);
        const filesFor = (re: RegExp) => {
          const out = new Set<string>();
          const walk = (c: OutputChunk) => {
            if (out.has(c.fileName) || inEntry.has(c.fileName)) return;
            out.add(c.fileName);
            c.viteMetadata?.importedCss.forEach((f) => out.add(f));
            c.imports.forEach((i) => bundle[i]?.type === 'chunk' && walk(bundle[i] as OutputChunk));
          };
          const page = chunks.find((c) => c.facadeModuleId && re.test(c.facadeModuleId));
          if (page) walk(page);
          return [...out];
        };
        const landing = filesFor(/src\/pages\/Landing\.tsx$/);
        const app = [...new Set([...filesFor(/src\/components\/Layout\.tsx$/), ...filesFor(/src\/pages\/Dashboard\.tsx$/)])];
        const font = Object.keys(bundle).find((f) => /beiruti-arabic-.*\.woff2$/.test(f));
        const script = `<script>(function(){var on=false;try{var s=JSON.parse(localStorage.getItem('talaqa-progress-v1')||'null');on=!!(s&&s.state&&s.state.profile&&s.state.profile.onboarded)}catch(e){}(on?${JSON.stringify(app)}:${JSON.stringify(landing)}).forEach(function(f){var l=document.createElement('link');if(/\\.css$/.test(f)){l.rel='preload';l.as='style'}else{l.rel='modulepreload'}l.crossOrigin='';l.href=new URL('./'+f,document.baseURI).href;document.head.appendChild(l)})})();</script>`;
        const fontTag = font ? `<link rel="preload" as="font" type="font/woff2" crossorigin href="./${font}" />` : '';
        return html.replace('</head>', `    ${fontTag}\n    ${script}\n  </head>`);
      },
    },
  };
}

// Relative base so the build works on any static host (GitHub Pages, Netlify, a sub-folder…).
export default defineConfig({
  base: './',
  plugins: [react(), firstScreenPreload()],
  build: {
    rollupOptions: {
      output: {
        // Long-lived chunks: the React runtime and the course content change at different
        // rates from the app. Only modules that need it pull in the content: the shared
        // types and the landing's generated summary stay out of that chunk, otherwise a
        // first visit would download the whole course before it can paint.
        // (three.js is a dev dependency: it only renders the 3D objects offline, in scripts/render-3d.)
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler|react-router|zustand)\//.test(id)) return 'react';
          if (id.includes('/src/content/') && !/\/(types|summary|summary-types)\.ts$/.test(id)) return 'content';
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
