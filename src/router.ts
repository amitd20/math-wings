// Tiny hash router. Hash routing works on GitHub Pages without server config,
// and every navigation is a history entry, so the browser/Android back button works.

import { useEffect, useState } from 'react';

export type Route =
  | { name: 'main' }
  | { name: 'userNew' }
  | { name: 'userEdit'; id: string }
  | { name: 'userView'; id: string }
  | { name: 'ranks'; tab?: string }
  | { name: 'modes' }
  | { name: 'play'; mode: string }
  | { name: 'results' }
  | { name: 'settings' }
  | { name: 'howto'; next?: string };

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(query);
  switch (parts[0]) {
    case 'user':
      if (parts[1] === 'new') return { name: 'userNew' };
      if (parts[1] && parts[2] === 'edit') return { name: 'userEdit', id: parts[1] };
      if (parts[1]) return { name: 'userView', id: parts[1] };
      break;
    case 'ranks':
      return { name: 'ranks', tab: params.get('tab') ?? undefined };
    case 'modes':
      return { name: 'modes' };
    case 'play':
      if (parts[1]) return { name: 'play', mode: parts[1] };
      break;
    case 'results':
      return { name: 'results' };
    case 'settings':
      return { name: 'settings' };
    case 'howto':
      return { name: 'howto', next: params.get('next') ?? undefined };
  }
  return { name: 'main' };
}

/** A blocker returns true to cancel leaving the current route (used by the game to pause on back). */
let blocker: (() => boolean) | null = null;
export function setNavigationBlocker(fn: (() => boolean) | null): void {
  blocker = fn;
}

let currentHash = typeof location !== 'undefined' ? location.hash : '';

export function navigate(to: string, opts: { replace?: boolean } = {}): void {
  const hash = to.startsWith('#') ? to : `#${to}`;
  blocker = null;
  if (opts.replace) {
    history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = hash;
  }
}

export function goBack(fallback = '/'): void {
  if (history.length > 1) history.back();
  else navigate(fallback, { replace: true });
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => {
      if (location.hash === currentHash) return;
      if (blocker && blocker()) {
        // Stay: put the previous URL back without leaving the screen.
        history.pushState(null, '', currentHash || '#/');
        return;
      }
      currentHash = location.hash;
      setRoute(parseHash(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
