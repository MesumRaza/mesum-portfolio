// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://mesum-portfolio.mhemani.workers.dev',
  output: 'static',
  trailingSlash: 'ignore',
  compressHTML: true,
});
