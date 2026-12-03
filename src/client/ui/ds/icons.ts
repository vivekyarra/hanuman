// Design-system icon set: 24-unit line icons, 1.8 stroke, `currentColor`.
// Strings are our own markup (safe for innerHTML).

const P: Record<string, string> = {
  play: "<path d='M8 5.5v13l10.5-6.5z' fill='currentColor' stroke='none'/>",
  map: "<path d='M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20z'/><path d='M9 4v13.5M15 6.5V20'/>",
  trophy: "<path d='M7.5 4h9v5a4.5 4.5 0 0 1-9 0z'/><path d='M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5V17M8.5 20h7M9.5 17h5'/>",
  book: "<path d='M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z'/><path d='M12 6.5v13'/>",
  swords: "<path d='M4 4l9.5 9.5M4 4v3.5M4 4h3.5M20 4l-9.5 9.5M20 4v3.5M20 4h-3.5'/><path d='M6.5 15.5l2 2M15.5 17.5l2-2M8 19.5l-3.5 0 0-3.5M16 19.5h3.5V16'/>",
  gear: "<circle cx='12' cy='12' r='3.2'/><path d='M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7'/>",
  soundOn: "<path d='M4 9.5h3.5L12 5.5v13l-4.5-4H4z'/><path d='M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11'/>",
  soundOff: "<path d='M4 9.5h3.5L12 5.5v13l-4.5-4H4z'/><path d='M16 9.5l5 5M21 9.5l-5 5'/>",
  back: "<path d='M14.5 5 7.5 12l7 7'/>",
  close: "<path d='M6 6l12 12M18 6 6 18'/>",
  share: "<path d='M4.5 5.5h15v10h-8l-4.5 4v-4H4.5z'/><path d='M8.5 10.5h7'/>",
  crown: "<path d='M4 17.5 3 7.5l5 4 4-6 4 6 5-4-1 10z'/><path d='M4 20h16'/>",
  flame: "<path d='M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.9 3.3-5.6 3.9-9.8 2.6 1.7 3.6 3.8 3.5 6 1-.6 1.7-1.6 1.9-2.9 2 1.7 3.7 4.2 3.7 6.9 0 3.5-2.6 6-6.5 6z'/>",
  star: "<path d='M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z'/>",
  lock: "<rect x='5' y='10.5' width='14' height='10' rx='2'/><path d='M8 10.5V8a4 4 0 0 1 8 0v2.5'/>",
  check: "<path d='M5 12.5 10 17.5 19 7'/>",
  retry: "<path d='M4.5 12a7.5 7.5 0 1 0 2.2-5.3'/><path d='M4.5 4v4h4'/>",
  eye: "<path d='M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z'/><circle cx='12' cy='12' r='3'/>",
  bolt: "<path d='M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z'/>",
  next: "<path d='M5 12h13M13 6l6 6-6 6'/>",
  pause: "<path d='M8.5 5.5v13M15.5 5.5v13' stroke-width='3'/>",
  users: "<circle cx='9' cy='8.5' r='3.2'/><path d='M3 19.5c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3'/><path d='M15.5 5.6a3.2 3.2 0 0 1 0 6M17.5 14.6c1.8.7 3 2.4 3.5 4.9'/>",
  join: "<circle cx='12' cy='12' r='8.5'/><path d='M12 8v8M8 12h8'/>",
  sun: "<circle cx='12' cy='12' r='4'/><path d='M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8'/>",
  mote: "<circle cx='12' cy='12' r='4.5' fill='currentColor' stroke='none'/><path d='M12 3v3M12 18v3M3 12h3M18 12h3'/>",
  fall: "<path d='M12 4v12M7 11l5 5 5-5'/><path d='M5 20h14'/>",
  clock: "<circle cx='12' cy='13' r='7.5'/><path d='M12 9v4l2.5 2M9.5 2.5h5'/>",
  shield: "<path d='M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z'/>",
  sparkle: "<path d='M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z'/>",
  info: "<circle cx='12' cy='12' r='8.5'/><path d='M12 11v5.5M12 7.5v.5'/>",
  cloud: "<path d='M7 18.5h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 18.5z'/>",
  hand: "<path d='M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.4 6.5-6 6.5-2.5 0-4-1-5.4-3.2L4.5 13.6a1.6 1.6 0 0 1 2.6-1.8L9 14'/>",
};

export type IconName = keyof typeof P;

export const icon = (name: IconName | string, size = 24): string =>
  `<svg viewBox='0 0 24 24' width='${size}' height='${size}' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'>${P[name] ?? ''}</svg>`;
