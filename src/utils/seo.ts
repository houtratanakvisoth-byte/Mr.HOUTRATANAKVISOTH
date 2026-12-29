import { AppRoute, Post, Profile } from '../types';
import { pathFor, SITE_ORIGIN } from './routes';

export interface PageMeta {
  title: string;
  description: string;
  url: string;
  image: string;
  imageAlt: string;
  type: 'website' | 'article' | 'profile';
}

const SHARE_CARD = 'assets/share-card.jpg';

function absolute(address: string): string {
  if (/^https?:/i.test(address)) return address;
  return SITE_ORIGIN + pathFor('home') + address.replace(/^\//, '');
}

export function pageMeta(route: AppRoute, profile: Profile, post: Post | null = null): PageMeta {
  const { name } = profile;
  const card = { image: absolute(SHARE_CARD), imageAlt: `${name}, ${profile.role}` };
  if (post) {
    return {
      title: `${post.title} | ${name}`,
      description: post.excerpt,
      url: SITE_ORIGIN + pathFor('blog', post.slug),
      image: post.coverImage ? absolute(post.coverImage) : card.image,
      imageAlt: post.coverImage ? post.title : card.imageAlt,
      type: 'article',
    };
  }
  const page = (title: string, description: string, type: PageMeta['type'] = 'website'): PageMeta => ({
    title, description, type, ...card, url: SITE_ORIGIN + pathFor(route),
  });
  switch (route) {
    case 'projects':
      return page(`Projects by ${name}`, `Apps, websites and Telegram bots built by ${name}, including Student Hub, SOTH Restaurant, SOTH School Bot and Pink Messenger.`);
    case 'blog':
      return page(`Blog | ${name}`, `Articles by ${name} on web development, digital economics, mathematics teaching and the projects behind them.`);
    case 'cv':
      return page(`CV of ${name}`, `Curriculum vitae of ${name}: education, teaching experience, skills, projects and certificates. ${profile.role} in ${profile.location}.`, 'profile');
    case 'about':
      return page(`About ${name}`, profile.bioShort, 'profile');
    case 'contact':
      return page(`Contact ${name}`, `Send a message to ${name}, ${profile.role} in ${profile.location}.`);
    default:
      return page(`${name} | Digital Economics Student, Math Educator & Web Developer`, `${name} is a Digital Economics student at NUM International University, mathematics educator and web developer in ${profile.location}. See projects, articles and CV.`, 'profile');
  }
}

/** Data that tells search engines who the site is about. Contact details are left out on purpose. */
export function structuredData(route: AppRoute, profile: Profile, post: Post | null = null): object | null {
  const home = SITE_ORIGIN + pathFor('home');
  const person = {
    '@type': 'Person',
    '@id': `${home}#person`,
    name: profile.name,
    alternateName: 'Mr. SOTH',
    url: home,
    image: absolute(profile.avatarUrl),
    description: profile.bioShort,
    jobTitle: profile.role,
    affiliation: { '@type': 'CollegeOrUniversity', name: 'NUM International University' },
    homeLocation: { '@type': 'Place', name: profile.location },
    knowsAbout: ['Digital Economics', 'Mathematics', 'Web Development'],
    knowsLanguage: ['km', 'en'],
    sameAs: [profile.github, profile.linkedin].filter((a) => /^https?:\/\/([^/]+\.)?(github|linkedin)\.com\//i.test(a)),
  };
  if (post) {
    const meta = pageMeta(route, profile, post);
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      image: meta.image,
      datePublished: post.date,
      mainEntityOfPage: meta.url,
      author: person,
    };
  }
  if (route === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', '@id': `${home}#website`, url: home, name: profile.name, inLanguage: 'en' },
        { '@type': 'ProfilePage', url: home, mainEntity: person },
      ],
    };
  }
  if (route === 'about' || route === 'cv') {
    return { '@context': 'https://schema.org', '@type': 'ProfilePage', url: SITE_ORIGIN + pathFor(route), mainEntity: person };
  }
  return null;
}
