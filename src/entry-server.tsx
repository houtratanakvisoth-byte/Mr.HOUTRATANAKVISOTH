import { renderToString } from 'react-dom/server';
import App from './App';
import { blogApi } from './cloud';
import { projectPosts } from './data/projectPosts';
import type { NavTab, Post } from './types';
import { applySaved, mergePosts, SavedPortfolio } from './utils/portfolioUtils';
import { pathFor } from './utils/routes';
import { pageMeta, structuredData } from './utils/seo';

export async function loadSaved(): Promise<SavedPortfolio | null> {
  const response = await blogApi('/api/portfolio');
  return response.ok ? response.json() : null;
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Every public page as finished HTML pieces, plus the sitemap. */
export function renderSite(source: SavedPortfolio | null) {
  // The phone number stays out of the pages that search engines read; the app adds it in the browser.
  const content = applySaved(source);
  const profile = { ...content.profile, phone: '' };
  const personalData = content.cvData.personalData.filter((d) => !/phone/i.test(d.label));
  const saved: SavedPortfolio = { ...content, profile, cvData: { ...content.cvData, personalData } };
  const posts = mergePosts(projectPosts, content.posts);

  const page = (route: NavTab, post: Post | null = null) => {
    const meta = pageMeta(route, profile, post);
    const data = structuredData(route, profile, post);
    const tag = (kind: 'name' | 'property', key: string, value: string) =>
      `<meta ${kind}="${key}" content="${escapeHtml(value)}" />`;
    const head = [
      `<title>${escapeHtml(meta.title)}</title>`,
      tag('name', 'description', meta.description),
      `<link rel="canonical" href="${escapeHtml(meta.url)}" />`,
      tag('property', 'og:site_name', profile.name),
      tag('property', 'og:title', meta.title),
      tag('property', 'og:description', meta.description),
      tag('property', 'og:type', meta.type),
      tag('property', 'og:url', meta.url),
      tag('property', 'og:image', meta.image),
      tag('property', 'og:image:alt', meta.imageAlt),
      tag('name', 'twitter:card', 'summary_large_image'),
      ...(post ? [tag('property', 'article:published_time', post.date)] : []),
      ...(data ? [`<script type="application/ld+json">${json(data)}</script>`] : []),
    ].join('\n    ');
    const slug = post?.slug || '';
    return {
      file: `${pathFor(route, slug).slice(pathFor('home').length)}index.html`,
      url: meta.url,
      lastmod: post?.date,
      head,
      body: renderToString(<App saved={saved} initial={{ route, slug }} />),
    };
  };

  const routes: NavTab[] = ['home', 'projects', 'blog', 'cv', 'about', 'contact'];
  const pages = [...routes.map((r) => page(r)), ...posts.map((p) => page('blog', p))];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${escapeHtml(p.url)}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return { pages, sitemap, data: json(source && saved) };
}
