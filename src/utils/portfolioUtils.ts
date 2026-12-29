import { CVData, Profile } from '../types';

type Project = CVData['projects'][number];

/**
 * The bundled list decides the content and order of the projects it names.
 * Projects that exist only in the database are kept after them.
 */
export function mergeProjects(bundled: Project[], saved: Project[] = []): Project[] {
  const names = new Set(bundled.map((p) => p.name));
  return [...bundled, ...saved.filter((p) => !names.has(p.name))];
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

export function withGithub(profile: Profile, fallback: string): Profile {
  return isOnSite(profile.github, 'github.com') ? profile : { ...profile, github: fallback };
}
