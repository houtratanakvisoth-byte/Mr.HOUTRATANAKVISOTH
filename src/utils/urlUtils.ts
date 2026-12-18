/**
 * Validates URLs before rendering them in href/src attributes or storing them.
 * Allows http:, https:, mailto:, tel:, and local /assets/ paths.
 * Rejects javascript:, vbscript:, and untrusted data: URIs.
 */
export function toSafeUrl(rawUrl?: string, defaultProtocol: 'https' | 'none' = 'none'): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '#';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';

  // Reject dangerous protocols explicitly (including control chars / whitespace tricks)
  const normalized = trimmed.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:')
  ) {
    return '#';
  }

  // Allow safe relative asset paths
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  // Allow mailto / tel
  if (normalized.startsWith('mailto:') || normalized.startsWith('tel:')) {
    return trimmed;
  }

  // Allow explicit http / https
  if (normalized.startsWith('https://') || normalized.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return '#';
    }
  }

  // Handle domain strings like "mr-soth-cvs.pages.dev" when defaultProtocol is https
  if (defaultProtocol === 'https' && !normalized.includes(':')) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      return parsed.toString();
    } catch {
      return '#';
    }
  }

  return '#';
}
