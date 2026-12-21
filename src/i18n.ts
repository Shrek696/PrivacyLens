import es from './locales/es.ts';
import fr from './locales/fr.ts';
import de from './locales/de.ts';
import ar from './locales/ar.ts';
import hi from './locales/hi.ts';
import pt from './locales/pt.ts';
import zh from './locales/zh.ts';
import ja from './locales/ja.ts';
import ko from './locales/ko.ts';
import ru from './locales/ru.ts';
import tr from './locales/tr.ts';
import it from './locales/it.ts';
import id from './locales/id.ts';
import nl from './locales/nl.ts';
import pl from './locales/pl.ts';
import vi from './locales/vi.ts';
import fa from './locales/fa.ts';
import ur from './locales/ur.ts';
import sv from './locales/sv.ts';

export const languages = [
  { code: 'en', name: 'English', english: 'English' },
  { code: 'es', name: 'Español', english: 'Spanish' },
  { code: 'fr', name: 'Français', english: 'French' },
  { code: 'de', name: 'Deutsch', english: 'German' },
  { code: 'ar', name: 'العربية', english: 'Arabic' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi' },
  { code: 'pt', name: 'Português', english: 'Portuguese' },
  { code: 'zh', name: '中文', english: 'Chinese' },
  { code: 'ja', name: '日本語', english: 'Japanese' },
  { code: 'ko', name: '한국어', english: 'Korean' },
  { code: 'ru', name: 'Русский', english: 'Russian' },
  { code: 'tr', name: 'Türkçe', english: 'Turkish' },
  { code: 'it', name: 'Italiano', english: 'Italian' },
  { code: 'id', name: 'Bahasa Indonesia', english: 'Indonesian' },
  { code: 'nl', name: 'Nederlands', english: 'Dutch' },
  { code: 'pl', name: 'Polski', english: 'Polish' },
  { code: 'vi', name: 'Tiếng Việt', english: 'Vietnamese' },
  { code: 'fa', name: 'فارسی', english: 'Persian' },
  { code: 'ur', name: 'اردو', english: 'Urdu' },
  { code: 'sv', name: 'Svenska', english: 'Swedish' },
] as const;

const english = {
  "badge": "100% Free • No sign-up",
  "headlineStart": "What can ",
  "headlineAccent": "websites see?",
  "headlineEnd": "",
  "browserTitle": "Your Browser",
  "permissionsTitle": "Privacy Permissions",
  "browser": "Browser",
  "os": "Operating system",
  "screen": "Screen size",
  "language": "Language",
  "timezone": "Time zone",
  "refresh": "Refresh analysis",
  "done": "Analysis complete",
  "checking": "Checking…",
  "camera": "Camera",
  "microphone": "Microphone",
  "location": "Location",
  "notifications": "Notifications",
  "allowed": "Allowed",
  "blocked": "Blocked",
  "ask": "Ask First",
  "unavailable": "Unavailable",
  "fingerprint": "Browser fingerprinting",
  "fingerprintBody": "Combined, these details can make your browser easier to recognize.",
  "tips": "Protect your privacy",
  "local": "Analysis runs locally in your browser.",
  "more": "More details",
  "cookies": "Cookies",
  "storage": "Local storage",
  "threads": "CPU threads",
  "memory": "Device memory",
  "colorDepth": "Color depth",
  "gpc": "Global Privacy Control",
  "enabled": "Enabled",
  "disabled": "Disabled",
  "bits": "bits",
  "chooseLanguage": "Choose language",
  "search": "Search languages",
  "noResults": "No languages found",
  "lightMode": "Light mode",
  "darkMode": "Dark mode",
  "help": "Help",
  "close": "Close",
  "about": "PrivacyLens checks what your browser reports without asking for access. Results stay on this page and are never saved or sent.",
  "permissionsBody": "These permissions apply only to this site. Use the site controls next to the address bar to review or change them.",
  "allowedTip": "This site has permission. Revoke access you no longer need.",
  "askTip": "Your browser may ask before granting access. Allow it only when you trust the site and need the feature.",
  "blockedTip": "This site cannot use these features. Keep them blocked unless you need them.",
  "unavailableTip": "Your browser didn’t report a status. Check the site controls next to the address bar.",
  "trackingTip": "Turn on tracking protection in your browser and limit third-party cookies to make tracking across sites harder.",
  "browserInfo": "Sites can read the browser name and version it reports. Some browsers hide the exact version.",
  "osInfo": "Your browser may reveal the operating system you use.",
  "screenInfo": "Sites can read your display size in CSS pixels. This can differ from its physical resolution.",
  "languageInfo": "Sites can use your preferred language to choose what to display.",
  "timezoneInfo": "Your time zone can suggest a region, even when location access is blocked.",
  "cookiesInfo": "Cookies let sites remember sign-ins and preferences. Your browser may still block some cookies.",
  "storageInfo": "Sites can save data in this browser between visits when local storage is available.",
  "threadsInfo": "The number of processing threads your browser reports can help sites divide up work.",
  "memoryInfo": "Your browser may share a rough estimate of your device’s memory in GB.",
  "colorDepthInfo": "Color depth is the number of bits used to describe a pixel’s color.",
  "gpcInfo": "When enabled, this signal asks sites not to sell or share your personal data."
};

export type Copy = { [K in keyof typeof english]: string };
const translations: Record<(typeof languages)[number]['code'], Copy> = {
  en: english, es, fr, de, ar, hi, pt, zh, ja, ko, ru, tr, it, id, nl, pl, vi, fa, ur, sv,
};

export function getCopy(code: string): Copy {
  const language = languages.find(item => item.code === code.toLowerCase());
  return language ? translations[language.code] : english;
}
