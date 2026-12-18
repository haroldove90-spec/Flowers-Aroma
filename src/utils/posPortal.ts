// Dedicated POS Portal URL utilities (/pos, /pos-1, /pos-2)
import { AppUser, RemissionNote, SalesPoint } from '../types/greenhouse';

const DEFAULT_PROD_ORIGIN = 'https://flowers-aroma-vhiq.vercel.app';

export type PosPortalInstance = 'pos-1' | 'pos-2' | 'pos';
export type PortalMode = 'main' | PosPortalInstance;

export interface PosInstanceConfig {
  id: 'pos-1' | 'pos-2';
  path: '/pos-1' | '/pos-2';
  label: string;
  shortLabel: string;
  marketLabel: string;
  folioPrefix: 'POS1' | 'POS2';
  defaultSalesPointId: string;
  defaultSalesPointName: string;
  matchKeywords: string[];
  defaultUsername: 'pos1' | 'pos2';
}

export const POS_INSTANCE_CONFIG: Record<'pos-1' | 'pos-2', PosInstanceConfig> = {
  'pos-1': {
    id: 'pos-1',
    path: '/pos-1',
    label: 'POS 1 · Mercado México',
    shortLabel: 'POS 1 · México',
    marketLabel: 'Mercado México',
    folioPrefix: 'POS1',
    defaultSalesPointId: 'spoint-ceda-cdmx',
    defaultSalesPointName: 'Mercado México (Central de Abastos CDMX)',
    matchKeywords: ['mexico', 'méxico', 'cdmx', 'central de abasto', 'ceda', 'pos 1', 'pos1'],
    defaultUsername: 'pos1',
  },
  'pos-2': {
    id: 'pos-2',
    path: '/pos-2',
    label: 'POS 2 · Mercado Puebla',
    shortLabel: 'POS 2 · Puebla',
    marketLabel: 'Mercado Puebla',
    folioPrefix: 'POS2',
    defaultSalesPointId: 'spoint-mercado-puebla',
    defaultSalesPointName: 'Mercado Puebla',
    matchKeywords: ['puebla', 'pos 2', 'pos2'],
    defaultUsername: 'pos2',
  },
};

const normalizeText = (raw: string): string =>
  (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Returns the active POS portal instance from the browser URL, or null when on the main system.
 * Supports:
 * - /pos-1, /pos1, ?portal=pos-1, #/pos-1 -> 'pos-1' (Mercado México)
 * - /pos-2, /pos2, ?portal=pos-2, #/pos-2 -> 'pos-2' (Mercado Puebla)
 * - /pos, //pos, ?portal=pos, #/pos       -> 'pos'   (General POS)
 */
export function getPosPortalInstanceFromUrl(): PosPortalInstance | null {
  if (typeof window === 'undefined') return null;
  const rawPath = window.location.pathname || '/';
  const normalizedPath = rawPath.replace(/\/+/g, '/').replace(/\/+$/, '').toLowerCase();

  if (
    normalizedPath === '/pos-1' ||
    normalizedPath.startsWith('/pos-1/') ||
    normalizedPath === '/pos1' ||
    normalizedPath.startsWith('/pos1/')
  ) {
    return 'pos-1';
  }
  if (
    normalizedPath === '/pos-2' ||
    normalizedPath.startsWith('/pos-2/') ||
    normalizedPath === '/pos2' ||
    normalizedPath.startsWith('/pos2/')
  ) {
    return 'pos-2';
  }
  if (normalizedPath === '/pos' || normalizedPath.startsWith('/pos/')) {
    return 'pos';
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const portalParam = (params.get('portal') || params.get('mode') || '').trim().toLowerCase();
    if (portalParam === 'pos-1' || portalParam === 'pos1') return 'pos-1';
    if (portalParam === 'pos-2' || portalParam === 'pos2') return 'pos-2';
    if (portalParam === 'pos') return 'pos';
  } catch {
    // ignore malformed query string
  }

  const hash = (window.location.hash || '').trim().toLowerCase();
  if (hash === '#pos-1' || hash === '#/pos-1' || hash === '#pos1' || hash === '#/pos1') {
    return 'pos-1';
  }
  if (hash === '#pos-2' || hash === '#/pos-2' || hash === '#pos2' || hash === '#/pos2') {
    return 'pos-2';
  }
  if (hash === '#pos' || hash === '#/pos' || hash.startsWith('#/pos/')) {
    return 'pos';
  }

  return null;
}

/**
 * Resolves a fixed POS instance ('pos-1' or 'pos-2') from an authenticated user profile
 * (e.g. username 'pos1' / 'pos2' or department containing 'POS 1' / 'POS 2').
 */
export function getPosInstanceForUser(user: AppUser | null | undefined): 'pos-1' | 'pos-2' | null {
  if (!user) return null;
  const uname = normalizeText(user.username || '');
  const dept = normalizeText(`${user.department || ''} ${user.jobTitle || ''} ${user.fullName || ''}`);
  if (uname === 'pos1' || uname === 'pos-1' || uname === 'pos_1' || dept.includes('pos 1') || dept.includes('mercado mexico')) {
    return 'pos-1';
  }
  if (uname === 'pos2' || uname === 'pos-2' || uname === 'pos_2' || dept.includes('pos 2') || dept.includes('mercado puebla')) {
    return 'pos-2';
  }
  return null;
}

/**
 * Returns true when the current browser URL points to any dedicated POS portal (/pos, /pos-1, /pos-2).
 */
export function isPosPortalPath(): boolean {
  return getPosPortalInstanceFromUrl() !== null;
}

/**
 * Normalizes messy URLs like //pos-1/, /POS-2/, or //pos to their canonical clean path.
 */
export function normalizePosUrlIfNeeded(): void {
  if (typeof window === 'undefined') return;
  const instance = getPosPortalInstanceFromUrl();
  if (!instance) return;
  const canonical = instance === 'pos-1' ? '/pos-1' : instance === 'pos-2' ? '/pos-2' : '/pos';
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== canonical) {
    try {
      window.history.replaceState(null, '', canonical);
    } catch {
      // ignore sandboxed history restrictions
    }
  }
}

/**
 * Switches cleanly between dedicated POS portals (/pos-1, /pos-2, /pos) and the main system (/).
 */
export function navigateToPortal(mode: PortalMode): void {
  if (typeof window === 'undefined') return;
  const targetPath = mode === 'main' ? '/' : `/${mode}`;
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
export function getPosPortalUrl(instance: PosPortalInstance = 'pos'): string {
  const path = `/${instance}`;
  if (typeof window !== 'undefined' && window.location.origin) {
    return `${window.location.origin.replace(/\/+$/, '')}${path}`;
  }
  return `${DEFAULT_PROD_ORIGIN}${path}`;
}

/**
 * Finds the matching SalesPoint record for POS 1 (Mercado México) or POS 2 (Mercado Puebla).
 */
export function resolveSalesPointForPosInstance(
  instance: 'pos-1' | 'pos-2',
  salesPoints: SalesPoint[]
): SalesPoint | undefined {
  const cfg = POS_INSTANCE_CONFIG[instance];
  const byId = salesPoints.find((sp) => sp.id === cfg.defaultSalesPointId);
  if (byId) return byId;

  return salesPoints.find((sp) => {
    const hay = normalizeText(`${sp.name} ${sp.city || ''} ${sp.notes || ''}`);
    return cfg.matchKeywords.some((kw) => hay.includes(normalizeText(kw)));
  });
}

/**
 * Checks whether a RemissionNote belongs strictly to POS 1 or POS 2 so tablets never mix sales.
 */
export function noteBelongsToPosInstance(
  note: RemissionNote,
  instance: 'pos-1' | 'pos-2',
  resolvedSalesPointId?: string
): boolean {
  const cfg = POS_INSTANCE_CONFIG[instance];
  const folioUpper = (note.folio || '').toUpperCase();
  if (folioUpper.startsWith(`${cfg.folioPrefix}-`)) return true;

  // Exclude notes explicitly generated by the OTHER POS instance
  const otherCfg = POS_INSTANCE_CONFIG[instance === 'pos-1' ? 'pos-2' : 'pos-1'];
  if (folioUpper.startsWith(`${otherCfg.folioPrefix}-`)) return false;

  if (resolvedSalesPointId && note.salesPointId === resolvedSalesPointId) return true;
  if (note.salesPointId === cfg.defaultSalesPointId) return true;

  const spHay = normalizeText(`${note.salesPointName || ''} ${note.sellerName || ''}`);
  if (cfg.matchKeywords.some((kw) => spHay.includes(normalizeText(kw)))) return true;

  return false;
}
