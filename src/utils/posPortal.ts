// Dedicated POS Portal URL utilities (/pos)

const DEFAULT_PROD_ORIGIN = 'https://flowers-aroma-vhiq.vercel.app';

/**
 * Returns true when the current browser URL points to the dedicated POS portal:
 * - /pos, /pos/, //pos, /POS
 * - ?portal=pos or ?mode=pos
 * - #/pos or #pos
 */
export function isPosPortalPath(): boolean {
  if (typeof window === 'undefined') return false;
  const rawPath = window.location.pathname || '/';
  const normalizedPath = rawPath.replace(/\/+/g, '/').replace(/\/+$/, '').toLowerCase();
  if (normalizedPath === '/pos' || normalizedPath.startsWith('/pos/')) {
    return true;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const portalParam = (params.get('portal') || params.get('mode') || '').trim().toLowerCase();
    if (portalParam === 'pos') return true;
  } catch {
    // ignore malformed query string
  }

  const hash = (window.location.hash || '').trim().toLowerCase();
  if (hash === '#pos' || hash === '#/pos' || hash.startsWith('#/pos/')) {
    return true;
  }

  return false;
}

/**
 * Normalizes messy URLs like //pos, /POS/, or /pos/ to the canonical /pos path.
 */
export function normalizePosUrlIfNeeded(): void {
  if (typeof window === 'undefined') return;
  if (!isPosPortalPath()) return;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== '/pos') {
    try {
      window.history.replaceState(null, '', '/pos');
    } catch {
      // ignore sandboxed history restrictions
    }
  }
}

/**
 * Switches cleanly between the dedicated POS portal (/pos) and the main system (/).
 */
export function navigateToPortal(mode: 'pos' | 'main'): void {
  if (typeof window === 'undefined') return;
  const targetPath = mode === 'pos' ? '/pos' : '/';
  try {
    if (window.location.pathname !== targetPath || window.location.search || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    window.dispatchEvent(new PopStateEvent('popstate'));
  } catch {
    window.location.assign(targetPath);
  }
}

/**
 * Returns the full shareable POS portal link for the current deployment origin.
 */
export function getPosPortalUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return `${window.location.origin.replace(/\/+$/, '')}/pos`;
  }
  return `${DEFAULT_PROD_ORIGIN}/pos`;
}
