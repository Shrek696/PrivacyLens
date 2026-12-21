import '@fontsource-variable/figtree';
import '@fontsource-variable/montserrat';
import './style.css';
import { analyze, type Analysis, type PermissionKey, type PermissionState } from './analysis';
import { getCopy, languages } from './i18n';
import { icon, type Icon } from './icons';

const primary = ['browser', 'os', 'screen', 'language', 'timezone'] as const;
const extra = ['cookies', 'storage', 'threads', 'memory', 'colorDepth', 'gpc'] as const;
const permissions: PermissionKey[] = ['camera', 'microphone', 'location', 'notifications'];
const states: PermissionState[] = ['allowed', 'ask', 'blocked', 'unavailable'];
type Field = typeof primary[number] | typeof extra[number];
type Language = typeof languages[number];

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

const picker = $<HTMLDialogElement>('#languages');
const dialog = $<HTMLDialogElement>('#detail');
const search = $<HTMLInputElement>('.search input');
const refresh = $<HTMLButtonElement>('#refresh');
const more = $('#more');
const root = document.documentElement;
let locale: Language = languages[0];
let t = getCopy(locale.code);
let result: Analysis | undefined;
let checking = false;

function iconButton(button: HTMLElement, name: Icon, label: string) {
  button.replaceChildren(icon(name));
  button.title = label;
  button.setAttribute('aria-label', label);
}

function showDialog(title: string, ...content: HTMLElement[]) {
  $('#detail-title').textContent = title;
  $('#detail-body').replaceChildren(...content);
  dialog.showModal();
  dialog.scrollTop = 0;
}

function section(title: string, body: string) {
  const block = element('section', 'explanation');
  block.append(element('h3', '', title), element('p', '', body));
  return block;
}

function badge(state: PermissionState) {
  const pill = element('span', 'pill ' + state);
  pill.append(icon(state === 'allowed' ? 'ok' : state), element('span', '', t[state]));
  return pill;
}

function showTips(keys: PermissionKey[] = permissions) {
  if (!result) return;
  const content: HTMLElement[] = [element('p', 'scope', t.permissionsBody)];
  const current = result.permissions;
  for (const state of states) {
    const group = keys.filter(key => current[key] === state);
    if (!group.length) continue;
    const label = group.map(key => t[key]).join(' · ');
    const block = section(label, t[`${state}Tip`]);
    block.querySelector('h3')!.prepend(badge(state));
    content.push(block);
  }
  if (keys.length > 1) content.push(section(t.fingerprint, t.trackingTip));
  showDialog(keys.length === 1 ? t[keys[0]] : t.tips, ...content);
}

function languageName(tag: string) {
  try {
    const code = new Intl.Locale(tag).language;
    const label = new Intl.DisplayNames(locale.code, { type: 'language', fallback: 'none' }).of(code);
    if (label) return label.charAt(0).toLocaleUpperCase(locale.code) + label.slice(1);
  } catch { /* The raw browser locale is also a meaningful value. */ }
  return tag;
}

function format(field: Field) {
  if (!result) return '…';
  const value = result[field];
  if (value === null) return t.unavailable;
  if (typeof value === 'boolean') return value ? t.enabled : t.disabled;
  if (field === 'language') return languageName(String(value));
  if (field === 'memory') return '≈ ' + value.toLocaleString(locale.code) + ' GB';
  if (field === 'colorDepth') return value.toLocaleString(locale.code) + ' ' + t.bits;
  return value.toLocaleString(locale.code);
}

function valueLabel(field: Field) {
  const el = element('bdi', 'value', format(field));
  if (field === 'screen' || field === 'memory') el.dir = 'ltr';
  if (result?.[field] === null) el.classList.add('muted');
  return el;
}

function row(name: string, title: string, glyph: Icon) {
  const button = element('button', 'row');
  button.type = 'button';
  button.dataset.field = name;
  button.setAttribute('aria-haspopup', 'dialog');
  const label = element('span', 'row-label', title);
  label.append(icon('info'));
  button.append(icon(glyph), label);
  return button;
}

function browserRow(field: Field) {
  const glyph = field === 'browser' ? 'globe' : field === 'gpc' ? 'shield' : field;
  const button = row(field, t[field], glyph);
  button.append(valueLabel(field));
  button.onclick = () => {
    const reading = element('p', 'reading');
    reading.append(valueLabel(field));
    if (field === 'language' && result?.language) reading.append(element('bdi', '', ' (' + result.language + ')'));
    showDialog(t[field], reading, element('p', '', t[`${field}Info`]));
  };
  return button;
}

function permissionRow(key: PermissionKey) {
  const button = row(key, t[key], key);
  button.append(result ? badge(result.permissions[key]) : element('span', '', '…'));
  button.disabled = !result;
  button.onclick = () => showTips([key]);
  return button;
}

function renderRows() {
  $('#primary').replaceChildren(...primary.map(browserRow));
  $('#extra').replaceChildren(...extra.map(browserRow));
  $('#states').replaceChildren(...permissions.map(permissionRow));
}

function renderStatus() {
  refresh.disabled = checking;
  $('#status').replaceChildren(icon(checking ? 'refresh' : 'check'), checking ? t.checking : t.done);
  $('#status').classList.toggle('checking', checking);
}

async function inspect(manual = false) {
  if (checking) return;
  checking = true;
  renderStatus();
  try {
    // Let the refresh animation finish even when permission queries resolve instantly.
    const [report] = await Promise.all([analyze(), manual ? new Promise(r => setTimeout(r, 480)) : null]);
    result = report;
    renderRows();
  } finally {
    checking = false;
    renderStatus();
  }
}

function renderTheme() {
  const dark = root.dataset.theme === 'dark';
  iconButton($('#theme'), dark ? 'sun' : 'moon', dark ? t.lightMode : t.darkMode);
}

function renderMore() {
  const expanded = !$('#extra').hidden;
  more.setAttribute('aria-expanded', String(expanded));
  more.replaceChildren(expanded ? t.close : t.more, icon('down'));
}

function render() {
  root.lang = locale.code;
  root.dir = ['ar', 'fa', 'ur'].includes(locale.code) ? 'rtl' : 'ltr';
  $('#language').replaceChildren(icon('globe'), element('bdi', '', locale.name), icon('down'));
  $('#language').setAttribute('aria-label', t.chooseLanguage + ' · ' + locale.name);
  $('#language').title = t.chooseLanguage;
  renderTheme();
  iconButton($('#help'), 'help', t.help);
  document.querySelectorAll<HTMLElement>('.close').forEach(button => iconButton(button, 'close', t.close));
  $('.badge').replaceChildren(icon('ok'), t.badge);
  const accent = element('span', 'accent', t.headlineAccent);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  line.setAttribute('viewBox', '0 0 386 24');
  line.setAttribute('preserveAspectRatio', 'none');
  line.setAttribute('aria-hidden', 'true');
  line.innerHTML = '<path d="M6 18Q175 -2 380 15" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/>';
  accent.append(line);
  $('h1').replaceChildren(t.headlineStart, accent, t.headlineEnd);
  $('#browser-title').replaceChildren(icon('window'), element('span', '', t.browserTitle));
  $('#permissions-title').replaceChildren(icon('shield'), element('span', '', t.permissionsTitle));
  renderMore();
  renderRows();
  renderStatus();
  refresh.replaceChildren(icon('refresh'), element('span', '', t.refresh));
  const copy = element('div');
  copy.append(element('h3', '', t.fingerprint), element('p', '', t.fingerprintBody));
  $('#fingerprint').replaceChildren(icon('print'), copy);
  $('#tips').replaceChildren(element('span', '', t.tips), icon('arrow'));
  $('footer').replaceChildren(icon('lock'), t.local);
  $('#language-title').textContent = t.chooseLanguage;
  search.placeholder = t.search;
  search.setAttribute('aria-label', t.search);
  $('.empty').textContent = t.noResults;
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
}

function filterLanguages() {
  const query = normalize(search.value);
  const options = languages.filter(({ code, name, english }) => {
    return normalize([code, name, english, languageName(code)].join(' ')).includes(query);
  }).map(item => {
    const button = element('button', 'option');
    button.type = 'button';
    button.dataset.code = item.code;
    const native = element('bdi', '', item.name);
    native.lang = item.code;
    button.append(native);
    if (item.english !== item.name) {
      const english = element('bdi', 'translation', item.english);
      english.lang = 'en';
      button.append(english);
    }
    if (locale.code === item.code) {
      button.setAttribute('aria-current', 'true');
      button.append(icon('check'));
    }
    button.onclick = () => {
      picker.close();
      locale = item;
      t = getCopy(item.code);
      render();
    };
    return button;
  });
  $('#options').replaceChildren(...options);
  $('.empty').hidden = options.length !== 0;
  $('#options').scrollTop = 0;
}

$('.search span').append(icon('search'));
$('#language').onclick = () => {
  search.value = '';
  filterLanguages();
  picker.showModal();
  search.focus();
};
search.oninput = filterLanguages;
picker.onkeydown = event => {
  if (event.isComposing) return;
  const buttons = Array.from(picker.querySelectorAll<HTMLButtonElement>('.option'));
  const index = buttons.findIndex(button => button === document.activeElement);
  if (event.key === 'Enter' && document.activeElement === search) {
    event.preventDefault();
    buttons[0]?.click();
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const next = index + (event.key === 'ArrowDown' ? 1 : -1);
    (buttons[next] ?? search).focus();
  }
};

for (const modal of [dialog, picker]) {
  modal.querySelector<HTMLButtonElement>('.close')!.onclick = () => modal.close();
  modal.onclick = event => {
    if (event.target !== modal) return;
    const { left, right, top, bottom } = modal.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) modal.close();
  };
}

$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  renderTheme();
};
$('#help').onclick = () => showDialog(t.help,
  section('PrivacyLens · DuckGuard Security', t.about),
  section(t.permissionsTitle, t.permissionsBody),
  section(t.fingerprint, t.fingerprintBody + ' ' + t.trackingTip));
$('#tips').onclick = () => showTips();
refresh.onclick = () => void inspect(true);
more.onclick = () => {
  const panel = $('#extra');
  panel.hidden = !panel.hidden;
  renderMore();
  if (!panel.hidden) {
    panel.scrollIntoView({ block: 'nearest' });
  } else {
    window.scrollTo({ top: 0 });
  }
};

render();
void inspect();
