// Turns the built app into one finished HTML file per page, so that search engines
// and link previews can read the site without running JavaScript.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadSaved, renderSite } from '../dist-ssr/entry-server.js';

const dist = path.resolve('dist');
let saved = null;
for (let attempt = 0; attempt < 3 && !saved; attempt++) saved = await loadSaved().catch(() => null);
if (!saved) {
  // A daily rebuild must not replace saved articles with the bundled ones.
  if (process.env.GITHUB_EVENT_NAME === 'schedule') throw new Error('Could not load the saved content; keeping the published site.');
  console.warn('Could not load the saved content. Building with the bundled content.');
}

const template = await readFile(path.join(dist, 'index.html'), 'utf8');
const fill = (head, body, data) =>
  template
    .replace('<!--page-head-->', () => head)
    .replace('<!--page-body-->', () => body)
    .replace('<!--page-data-->', () => `<script type="application/json" id="portfolio-data">${data}</script>`);

const { pages, sitemap, data } = renderSite(saved);
for (const page of pages) {
  const file = path.resolve(dist, decodeURIComponent(page.file));
  if (!file.startsWith(dist + path.sep)) throw new Error(`Unexpected page address: ${page.file}`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, fill(page.head, page.body, data));
}
// GitHub Pages shows this for an unknown address. The app then loads newer articles itself.
await writeFile(path.join(dist, '404.html'),
  fill('<title>Hout Ratanakvisoth</title>\n    <meta name="robots" content="noindex" />', '', data));
await writeFile(path.join(dist, 'sitemap.xml'), sitemap);
console.log(`Wrote ${pages.length} pages and the sitemap.`);
process.exit(0);
