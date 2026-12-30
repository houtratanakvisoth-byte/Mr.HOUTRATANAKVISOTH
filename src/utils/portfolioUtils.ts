import { CVData, Post, Profile } from '../types';
import { initialCategories, initialCVData, initialPosts, initialProfile } from '../data/portfolioData';

type Project = CVData['projects'][number];

/**
 * The bundled list decides the content and order of the projects it names.
 * Projects that exist only in the database are kept after them.
 */
export function mergeProjects(bundled: Project[], saved: Project[] = []): Project[] {
  const names = new Set(bundled.map((p) => p.name));
  return [...bundled, ...saved.filter((p) => !names.has(p.name))];
}

/** Articles from the code, then the saved ones. A saved article with the same slug wins. */
export function mergePosts(bundled: Post[], saved: Post[]): Post[] {
  const slugs = new Set(saved.map((p) => p.slug));
  return [...bundled.filter((p) => !slugs.has(p.slug)), ...saved];
}

/** True when the address is on the given site, so a link is never labelled as a site it does not open. */
export function isOnSite(address: string | undefined, site: string): boolean {
  if (!address) return false;
  try {
    const host = new URL(/^https?:/i.test(address) ? address : `https://${address}`).hostname;
    return host === site || host.endsWith(`.${site}`);
  } catch {
    return false;
  }
}

/** Uses the bundled GitHub or LinkedIn address when the saved one is not on that site. */
export function withSocialLinks(profile: Profile, bundled: Profile): Profile {
  return {
    ...profile,
    github: isOnSite(profile.github, 'github.com') ? profile.github : bundled.github,
    linkedin: isOnSite(profile.linkedin, 'linkedin.com') ? profile.linkedin : bundled.linkedin,
  };
}

/** The saved CV still names the old portfolio, so take that line from the code. */
function withCurrentSite(rows: CVData['personalData'] = []): CVData['personalData'] {
  const current = initialCVData.personalData.find((row) => row.label === 'Portfolio & Web Platform');
  return rows.map((row) => (current && row.label === current.label ? current : row));
}

/** Content saved in the database. */
export interface SavedPortfolio {
  profile?: Profile;
  cvData?: CVData;
  posts?: Post[];
  categories?: string[];
}

/** Saved content, with the bundled content for anything missing. */
export function applySaved(saved: SavedPortfolio | null) {
  const { profile, cvData, posts, categories } = saved || {};
  return {
    profile: profile
      ? withSocialLinks(profile, initialProfile)
      : initialProfile,
    // The admin cannot edit these sections, so the code holds their current version.
    cvData: cvData
      ? {
          ...cvData,
          personalData: withCurrentSite(cvData.personalData),
          experiences: initialCVData.experiences,
          certificates: initialCVData.certificates,
          projects: mergeProjects(initialCVData.projects, cvData.projects),
        }
      : initialCVData,
    posts: Array.isArray(posts) ? posts : initialPosts,
    categories: Array.isArray(categories) ? categories : initialCategories,
  };
}
