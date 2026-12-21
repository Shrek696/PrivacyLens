export type PermissionKey = 'camera' | 'microphone' | 'location' | 'notifications';
export type PermissionState = 'allowed' | 'blocked' | 'ask' | 'unavailable';

export type Analysis = {
  browser: string | null;
  os: string | null;
  screen: string | null;
  language: string | null;
  timezone: string | null;
  cookies: boolean | null;
  storage: boolean | null;
  threads: number | null;
  memory: number | null;
  colorDepth: number | null;
  gpc: boolean | null;
  permissions: Record<PermissionKey, PermissionState>;
};

type ClientHints = {
  brands?: readonly { brand: string; version: string }[];
  platform?: string;
};

type BrowserNavigator = Navigator & {
  deviceMemory?: number;
  globalPrivacyControl?: boolean;
  userAgentData?: ClientHints;
};

type BrowserIdentity = { name: string; version: string | null };
type BrowserPermissionName = Exclude<PermissionKey, 'location'> | 'geolocation';

// Product tokens come before the compatibility tokens they often include.
const browserPatterns: readonly (readonly [string, RegExp])[] = [
  ['Edge', /\b(?:Edg|Edge|EdgA|EdgiOS)\/([\d.]+)?/i],
  ['Opera', /\b(?:OPR|OPiOS)\/([\d.]+)?/i],
  ['Vivaldi', /\bVivaldi\/([\d.]+)?/i],
  ['Brave', /\bBrave\/([\d.]+)?/i],
  ['DuckDuckGo', /\bDuckDuckGo\/([\d.]+)?/i],
  ['Samsung Internet', /\bSamsungBrowser\/([\d.]+)?/i],
  ['Yandex Browser', /\bYaBrowser\/([\d.]+)?/i],
  ['Waterfox', /\bWaterfox\/([\d.]+)?/i],
  ['Firefox', /\b(?:Firefox|FxiOS)\/([\d.]+)?/i],
  ['Chromium', /\bChromium\/([\d.]+)?/i],
  ['Chrome', /\b(?:HeadlessChrome|Chrome|CriOS)\/([\d.]+)?/i],
  // Chromium products also include "Safari/" for compatibility.
  ['Safari', /\bVersion\/([\d.]+)\s+.*Safari\//i],
  ['Safari', /\bMacintosh\b.*\bAppleWebKit\/.*\bSafari\//i],
  ['Internet Explorer', /\b(?:MSIE\s+|Trident\/[^)]*\brv:)([\d.]+)?/i],
];

const browserBrands: ReadonlyMap<string, string> = new Map([
  ['Microsoft Edge', 'Edge'],
  ['Opera', 'Opera'],
  ['Opera GX', 'Opera GX'],
  ['Vivaldi', 'Vivaldi'],
  ['Brave', 'Brave'],
  ['DuckDuckGo', 'DuckDuckGo'],
  ['Samsung Internet', 'Samsung Internet'],
  ['Google Chrome', 'Chrome'],
  ['HeadlessChrome', 'Chrome'],
  ['Chromium', 'Chromium'],
]);

const osPatterns: readonly (readonly [string, RegExp])[] = [
  ['Windows', /\b(?:Windows|Win32|Win64)\b/i],
  ['Chrome OS', /\b(?:CrOS|Chrome\s?OS)\b/i],
  ['Android', /\bAndroid\b/i],
  ['iOS', /\b(?:iPhone|iPad|iPod|iOS)\b/i],
  ['macOS', /\b(?:Macintosh|Mac OS X|macOS|MacIntel|MacPPC)\b/i],
  ['FreeBSD', /\bFreeBSD\b/i],
  ['OpenBSD', /\bOpenBSD\b/i],
  ['Linux', /\bLinux\b/i],
];

function readSafely<T>(read: () => T): T | null {
  try {
    return read();
  } catch {
    return null;
  }
}

function readText(read: () => unknown): string | null {
  const value = readSafely(read);
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function readBoolean(read: () => unknown): boolean | null {
  const value = readSafely(read);
  return typeof value === 'boolean' ? value : null;
}

function readPositiveNumber(read: () => unknown, integer = true): number | null {
  const value = readSafely(read);
  if (typeof value !== 'number' || value <= 0) return null;
  const valid = integer ? Number.isSafeInteger(value) : Number.isFinite(value);
  return valid ? value : null;
}

function reportedVersion(value: unknown): string | null {
  return typeof value === 'string' && /^\d+(?:\.\d+)*$/.test(value) ? value : null;
}

function browserFromUserAgent(userAgent: string | null): BrowserIdentity | null {
  if (!userAgent) return null;

  for (const [name, pattern] of browserPatterns) {
    const match = pattern.exec(userAgent);
    if (match) return { name, version: reportedVersion(match[1]) };
  }
  return null;
}

function browserFromBrands(brands: ClientHints['brands']): BrowserIdentity | null {
  let chromium: BrowserIdentity | null = null;
  for (const entry of brands ?? []) {
    const name = browserBrands.get(entry.brand);
    if (!name) continue;

    const identity = { name, version: reportedVersion(entry.version) };
    if (name !== 'Chromium') return identity;
    chromium = identity;
  }
  return chromium;
}

function describeBrowser(userAgent: BrowserIdentity | null, hint: BrowserIdentity | null): string | null {
  // A product brand can identify a browser that uses a generic Chromium UA.
  const genericUserAgent = userAgent?.name === 'Chrome' || userAgent?.name === 'Chromium';
  const specificHint = hint && hint.name !== 'Chromium' && hint.name !== 'Chrome';
  const identity = genericUserAgent && specificHint ? hint : userAgent ?? hint;
  if (!identity) return null;

  const version = identity.version ?? (identity.name === hint?.name ? hint.version : null);
  return version ? `${identity.name} ${version}` : identity.name;
}

function identifyOs(value: string | null): string | null {
  return value ? osPatterns.find(([, pattern]) => pattern.test(value))?.[0] ?? null : null;
}

async function queryPermission(
  permissions: Permissions | null | undefined,
  name: BrowserPermissionName,
): Promise<PermissionState> {
  try {
    // query() reports the current document's effective state without requesting access.
    // Older DOM typings omit camera and microphone descriptors.
    const status = await permissions?.query({ name: name as PermissionName });
    switch (status?.state) {
      case 'granted': return 'allowed';
      case 'denied': return 'blocked';
      case 'prompt': return 'ask';
      default: return 'unavailable';
    }
  } catch {
    return 'unavailable';
  }
}

// Some browsers expose the notification decision separately from the
// Permissions API. Reading this property cannot trigger a prompt.
function notificationState(): PermissionState {
  switch (readSafely(() => window.Notification?.permission)) {
    case 'granted': return 'allowed';
    case 'denied': return 'blocked';
    case 'default': return 'ask';
    default: return 'unavailable';
  }
}

export async function analyze(): Promise<Analysis> {
  // In Node or another non-window environment, avoid reporting host values.
  const browserWindow = typeof window === 'undefined' ? undefined : window;
  const navigator = readSafely((): BrowserNavigator | undefined => browserWindow?.navigator);
  const userAgent = readText(() => navigator?.userAgent);
  const hints = readSafely(() => navigator?.userAgentData);
  const browser = describeBrowser(
    browserFromUserAgent(userAgent),
    readSafely(() => browserFromBrands(hints?.brands)),
  );
  const os = identifyOs(readText(() => hints?.platform)) ??
    identifyOs(userAgent) ?? identifyOs(readText(() => navigator?.platform));

  const display = readSafely(() => browserWindow?.screen);
  const width = readPositiveNumber(() => display?.width);
  const height = readPositiveNumber(() => display?.height);
  // The accessor can be blocked. Reading it checks API access without touching
  // any storage entries. Write access and available quota are left untested.
  const localStorage = readSafely(() => browserWindow?.localStorage);
  const signals = {
    browser,
    os,
    screen: width === null || height === null ? null : `${width} × ${height}`,
    language: readText(() => navigator?.language),
    timezone: readText(() => browserWindow?.Intl.DateTimeFormat().resolvedOptions().timeZone),
    cookies: readBoolean(() => navigator?.cookieEnabled),
    storage: typeof localStorage === 'object' && localStorage !== null ? true : null,
    threads: readPositiveNumber(() => navigator?.hardwareConcurrency),
    memory: readPositiveNumber(() => navigator?.deviceMemory, false),
    colorDepth: readPositiveNumber(() => display?.colorDepth),
    gpc: readBoolean(() => navigator?.globalPrivacyControl),
  };

  const permissions = readSafely(() => navigator?.permissions);
  const [camera, microphone, location, notifications] = await Promise.all([
    queryPermission(permissions, 'camera'),
    queryPermission(permissions, 'microphone'),
    queryPermission(permissions, 'geolocation'),
    queryPermission(permissions, 'notifications'),
  ]);

  return {
    ...signals,
    permissions: {
      camera, microphone, location,
      notifications: notifications === 'unavailable' ? notificationState() : notifications,
    },
  };
}
