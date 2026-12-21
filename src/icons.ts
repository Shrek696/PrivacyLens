// Original stroke icons. All geometry is constant, independent of browser data.
const paths = {
  globe: '<circle cx="12" cy="12" r="10.5"/><ellipse cx="12" cy="12" rx="4.65" ry="10.5"/><path d="M1.5 12h21"/>',
  sun: '<circle cx="12" cy="12" r="5.2"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1m0-15.6-2.1 2.1M6.3 17.7l-2.1 2.1"/>',
  moon: '<path d="M21.5 14.8A10 10 0 0 1 9.2 2.5a10 10 0 1 0 12.3 12.3Z"/>',
  help: '<circle cx="12" cy="12" r="10.3"/><path d="M8.8 9A3.2 3.2 0 1 1 14 11.5c-1.6 1.1-2 1.4-2 3M12 18v.1"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 6 6"/>',
  ok: '<circle cx="12" cy="12" r="10.5"/><path d="m7.6 12 3.1 3.2 5.9-6.7"/>',
  check: '<path d="m3 12 6 6L21 6"/>',
  arrow: '<path d="M2 12h20m-7-7 7 7-7 7"/>',
  window: '<rect x="1" y="3.6" width="22" height="16.8" rx="1.7"/><path d="M1 9.6h22M4 6.6h.01M7 6.6h.01M10 6.6h.01"/>',
  shield: '<path d="M12 1.6c-3 2.5-6.5 3.1-8.8 3.4v6c0 5 3.8 9 8.8 11.4 5-2.4 8.8-6.4 8.8-11.4V5c-2.3-.3-5.8-.9-8.8-3.4Z"/><path d="m8.6 12 2.5 2.5 4.7-5"/>',
  os: '<rect x="1.5" y="2.7" width="21" height="15.3" rx="1.2"/><path d="M12 18v3.5m-5 0h10"/>',
  screen: '<path d="M2 8V3h5m10 0h5v5M2 16v5h5m10 0h5v-5"/>',
  language: '<path d="m1 18 5-14h1.7l5 14M3 13h8m1-5h11m-5.5-3v3m3.1 0c-.5 6-4.1 11-9.6 13m3.9-10c.9 4.4 4.5 8.3 8.1 10"/>',
  timezone: '<circle cx="12" cy="12" r="10.5"/><path d="M12 5.6V12l4 3"/>',
  camera: '<path d="M3 6.5h3l2.3-3h7.4l2.3 3h3c1 0 1.8.8 1.8 1.8v10.2c0 1.1-.8 2-1.8 2H3c-1 0-1.8-.9-1.8-2V8.3c0-1 .8-1.8 1.8-1.8Z"/><circle cx="12" cy="13" r="4.3"/><path d="M19.5 9.3h.1"/>',
  microphone: '<rect x="8" y="1" width="8" height="14.5" rx="4"/><path d="M4 11a8 8 0 0 0 16 0m-8 8v4"/>',
  location: '<path d="M20.2 9.7c0 5.6-8.2 13.3-8.2 13.3S3.8 15.3 3.8 9.7a8.2 8.2 0 0 1 16.4 0Z"/><circle cx="12" cy="9.7" r="2.8"/>',
  notifications: '<path d="M3.3 17.6C5 15 5.5 14.7 5.5 9a6.5 6.5 0 0 1 13 0c0 5.7.5 6 2.2 8.6q.4 1-1 1H4.3q-1.4 0-1-1ZM10 21a2.3 2.3 0 0 0 4 0M12 1v1.5"/>',
  ask: '<circle cx="12" cy="12" r="10.4"/><path d="M12 6.6v6.2m0 4v.1"/>',
  blocked: '<circle cx="12" cy="12" r="10.4"/><path d="M4.7 4.7l14.6 14.6"/>',
  unavailable: '<circle cx="12" cy="12" r="10.4"/><path d="M7.5 12h9"/>',
  refresh: '<path d="M21.4 10a9.5 9.5 0 1 0-.7 6M21.5 4v6.2h-6.2"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="1.4"/><path d="M7.1 10V7a4.9 4.9 0 1 1 9.8 0v3"/>',
  cookies: '<path d="M22 12a10 10 0 1 1-10-10 5 5 0 0 0 5 5 5 5 0 0 0 5 5ZM8 9v.1M12 13v.1M8 16v.1M16 16v.1"/>',
  storage: '<ellipse cx="12" cy="5" rx="9" ry="3.5"/><path d="M3 5v14c0 4.7 18 4.7 18 0V5M3 12c0 4.7 18 4.7 18 0"/>',
  threads: '<rect x="4.5" y="4.5" width="15" height="15" rx="2"/><path d="M9 1v3m6-3v3M9 20v3m6-3v3M1 9h3m-3 6h3m16-6h3m-3 6h3M9 9h6v6H9Z"/>',
  memory: '<rect x="1" y="5" width="22" height="13" rx="2"/><path d="M6 10v3m6-3v3m6-3v3M6 18v3m4-3v3m4-3v3m4-3v3"/>',
  colorDepth: '<path d="M12 2a10 10 0 0 0 0 20c4 0 0-6 4-6h2c7 0 4-14-6-14Z"/><circle cx="7" cy="11" r=".7"/><circle cx="11" cy="7" r=".7"/><circle cx="16" cy="9" r=".7"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.1"/>',
  print: '<circle cx="9.7" cy="9.7" r="8.5" stroke-width="1.65"/><path d="m15.8 15.8 6.6 6.6" stroke-width="1.8"/><path d="m18.7 18.7 3.7 3.7" stroke-width="2.8"/><g stroke-width=".92"><path d="M5 10c0-6.9 9.5-6.8 9.5-.3M5 11.3l.4 1.7m9-1.7-.5 2.1M7 13.9c1.2-2-.9-4.1.9-5.9C9.6 6.3 12.4 7.3 12.4 10c0 1.6-.8 3.1.3 4.1M9.8 9.6c-.3 1.3.8 3.4-.8 5m1.7-1 .3 1"/></g>',
};

export type Icon = keyof typeof paths;
export function icon(name: Icon): SVGSVGElement {
  const box = document.createElement('template');
  box.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
  return box.content.firstElementChild as SVGSVGElement;
}
