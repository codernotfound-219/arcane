type NavigationIntent =
  | { kind: 'url'; url: string }
  | { kind: 'search'; query: string; url: string; };

function looksLikeHostPort(input: string): boolean {
  const authority = input.match(/^[^/?#]+/)?.[0] ?? '';
  const hasExplicitPort = /:\d+$/.test(authority);
  if (!hasExplicitPort) return false;

  try {
    const parsed = new URL(`https://${input}`);
    const hostname = parsed.hostname;

    return (
      !parsed.username &&
      !parsed.password &&
      (
        hostname === 'localhost' ||
        hostname.endsWith('.localhost') ||
        hostname.includes('.') ||
        hostname.startsWith('[')
      )
    );
  } catch {
    return false;
  }
}

function createURLIntent(input: string): NavigationIntent | null {
  try {
    const parsed = new URL(input);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) return null;
    return {
      kind: 'url',
      url: parsed.href
    };
  } catch {
    return null;
  }
}

function createSearchIntent(query: string): NavigationIntent {
  const searchURL = new URL('https://www.google.com/search');
  searchURL.searchParams.set('q', query);
  return {
    kind: 'search',
    query,
    url: searchURL.href
  };
}

export function resolveNavigationInput(value: unknown): NavigationIntent | null {
  if (typeof value !== 'string') return null;

  const input = value.trim();
  if (!input) return null;

  const validURL = /^https?:\/\//i.test(input);
  const hasUnsupportedScheme = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(input);
  const ordinarySearchQuery = /\s/.test(input);
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(input);

  if (validURL) return createURLIntent(input);                  // CASE 1: Valid URL
  if (hasUnsupportedScheme) return null;                        // CASE 2: unsupported schemes
  if (ordinarySearchQuery) return createSearchIntent(input);    // CASE 3: Ordinary search query
  if (hasExplicitScheme && !looksLikeHostPort(input)) return null;

  try {
    const parsed = new URL(`https://${input}`);
    const isLocalhost = parsed.hostname === 'localhost' || parsed.hostname.endsWith('.localhost');
    const looksLikeDomain = parsed.hostname.includes('.');
    const isIPv6 = parsed.hostname.startsWith('[');

    if (
      parsed.hostname &&
      !parsed.username &&
      !parsed.password &&
      (isLocalhost || looksLikeDomain || isIPv6)
    ) {
      return {
        kind: 'url',
        url: parsed.href
      };
    }
  } catch {
  }

  return createSearchIntent(input);
}
