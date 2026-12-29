import { AppRoute, NavTab } from '../types';

export const SITE_ORIGIN = 'https://houtratanakvisoth-byte.github.io';

const PAGES: NavTab[] = ['home', 'projects', 'blog', 'cv', 'about', 'contact'];

export interface Location {
  route: AppRoute;
  slug: string;
}

/**
 * Address of a page. Public pages have their own path so that search engines see
 * each one. The admin stays behind the hash, which search engines ignore.
 */
export function pathFor(route: AppRoute, slug = ''): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  if (route === 'admin') return `${base}#/admin`;
  if (route === 'admin-login') return `${base}#/admin/login`;
  if (route === 'home') return base;
  return `${base}${route}/${slug ? `${encodeURIComponent(slug)}/` : ''}`;
}

function matchRoute(path: string): Location | null {
  const clean = path.replace(/^\/+|\/+$/g, '');
  const lower = clean.toLowerCase();
  if (lower === 'admin/login') return { route: 'admin-login', slug: '' };
  if (lower === 'admin' || lower.startsWith('admin/')) return { route: 'admin', slug: '' };
  if (lower.startsWith('blog/')) {
    try {
      return { route: 'blog', slug: decodeURIComponent(clean.slice(5)) };
    } catch {
      return { route: 'blog', slug: '' };
    }
  }
  const page = PAGES.find((p) => p === lower);
  return page ? { route: page, slug: '' } : null;
}

/** Page for an address. Links shared earlier, such as #/blog/my-article, still work. */
export function parseLocation(pathname: string, hash: string): Location {
  const fromHash = hash && (hash === '#/' ? matchRoute('home') : matchRoute(hash.replace(/^#/, '')));
  if (fromHash) return fromHash;
  const base = import.meta.env?.BASE_URL ?? '/';
  const path = pathname.toLowerCase().startsWith(base.toLowerCase()) ? pathname.slice(base.length) : pathname;
  return matchRoute(path) || { route: 'home', slug: '' };
}
