// Original avatar art as SVG. The same SVG is used in the UI (<img>) and in the game (drawn to canvas),
// so the face composite always looks the same everywhere.

export type AvatarId = 'bird' | 'owl' | 'bee' | 'dragon';
export const AVATAR_IDS: AvatarId[] = ['bird', 'owl', 'bee', 'dragon'];

interface AvatarDef {
  /** Body markup drawn behind the face slot. */
  body: string;
  /** Markup drawn on top of the face (beak, antennae…). */
  front: string;
  /** Default face drawn inside the face slot when no photo is set. */
  defaultFace: string;
  face: { cx: number; cy: number; r: number };
  ring: string;
}

const DEFS: Record<AvatarId, AvatarDef> = {
  bird: {
    body: `
      <path d="M14 46 L2 36 L6 52 L0 62 L16 60 Z" fill="#ff9f1c" stroke="#1d2b53" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="54" cy="55" rx="40" ry="35" fill="#ffd23f" stroke="#1d2b53" stroke-width="3"/>
      <ellipse cx="58" cy="70" rx="24" ry="16" fill="#fff3b0"/>
      <path d="M26 54 q12 -20 30 -6 q-8 20 -30 6z" fill="#ffb703" stroke="#1d2b53" stroke-width="2.5" stroke-linejoin="round"/>`,
    front: `<path d="M90 46 L112 54 L90 62 Z" fill="#fb8500" stroke="#1d2b53" stroke-width="2.5" stroke-linejoin="round"/>`,
    defaultFace: `
      <circle cx="72" cy="40" r="11" fill="#fff" stroke="#1d2b53" stroke-width="2.5"/>
      <circle cx="75" cy="41" r="5" fill="#1d2b53"/><circle cx="76.5" cy="39" r="1.6" fill="#fff"/>
      <circle cx="80" cy="58" r="5" fill="#ff8fab" opacity=".7"/>`,
    face: { cx: 70, cy: 42, r: 19 },
    ring: '#ff9f1c',
  },
  owl: {
    body: `
      <path d="M30 22 L26 4 L44 16 Z M84 22 L90 4 L72 16 Z" fill="#8d5a3b" stroke="#1d2b53" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="58" cy="56" rx="38" ry="40" fill="#a86b45" stroke="#1d2b53" stroke-width="3"/>
      <ellipse cx="58" cy="74" rx="22" ry="18" fill="#f1d7b5"/>
      <path d="M48 70 l4 4 l4 -4 M60 70 l4 4 l4 -4 M54 80 l4 4 l4 -4" stroke="#a86b45" stroke-width="2" fill="none"/>
      <path d="M22 56 q-10 16 4 30 q10 -12 -4 -30z" fill="#8d5a3b" stroke="#1d2b53" stroke-width="2.5"/>
      <ellipse cx="58" cy="40" rx="30" ry="22" fill="#f1d7b5" stroke="#1d2b53" stroke-width="2"/>`,
    front: `<path d="M54 50 L62 50 L58 60 Z" fill="#ffb703" stroke="#1d2b53" stroke-width="2" stroke-linejoin="round"/>`,
    defaultFace: `
      <circle cx="47" cy="40" r="11" fill="#fff" stroke="#1d2b53" stroke-width="2.5"/>
      <circle cx="69" cy="40" r="11" fill="#fff" stroke="#1d2b53" stroke-width="2.5"/>
      <circle cx="49" cy="41" r="5.5" fill="#1d2b53"/><circle cx="71" cy="41" r="5.5" fill="#1d2b53"/>
      <circle cx="50.5" cy="39" r="1.7" fill="#fff"/><circle cx="72.5" cy="39" r="1.7" fill="#fff"/>`,
    face: { cx: 58, cy: 42, r: 21 },
    ring: '#8d5a3b',
  },
  bee: {
    body: `
      <ellipse cx="40" cy="22" rx="18" ry="12" fill="#dff3ff" stroke="#1d2b53" stroke-width="2" opacity=".9" transform="rotate(-20 40 22)"/>
      <ellipse cx="58" cy="20" rx="16" ry="11" fill="#dff3ff" stroke="#1d2b53" stroke-width="2" opacity=".9" transform="rotate(15 58 20)"/>
      <path d="M8 58 L-2 62 L8 66 Z" fill="#1d2b53"/>
      <ellipse cx="44" cy="60" rx="38" ry="28" fill="#ffd23f" stroke="#1d2b53" stroke-width="3"/>
      <path d="M30 34 q-8 26 0 52 M46 32 q-8 28 0 56 M62 34 q-8 26 0 52" stroke="#1d2b53" stroke-width="9" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="50" r="22" fill="#ffd23f" stroke="#1d2b53" stroke-width="3"/>`,
    front: `
      <path d="M80 30 q-4 -14 -12 -20 M92 30 q4 -14 12 -18" stroke="#1d2b53" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="68" cy="10" r="4" fill="#1d2b53"/><circle cx="104" cy="12" r="4" fill="#1d2b53"/>`,
    defaultFace: `
      <circle cx="82" cy="46" r="5.5" fill="#1d2b53"/><circle cx="96" cy="46" r="5.5" fill="#1d2b53"/>
      <circle cx="83.5" cy="44.5" r="1.7" fill="#fff"/><circle cx="97.5" cy="44.5" r="1.7" fill="#fff"/>
      <path d="M82 58 q7 7 14 0" stroke="#1d2b53" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    face: { cx: 88, cy: 50, r: 18 },
    ring: '#1d2b53',
  },
  dragon: {
    body: `
      <path d="M18 62 q-14 4 -18 -10 l8 2 l-2 -8 l8 6 q4 6 12 4z" fill="#38b000" stroke="#1d2b53" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M40 40 q-10 -30 14 -34 q-2 16 10 26z" fill="#9d4edd" stroke="#1d2b53" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="50" cy="60" rx="36" ry="30" fill="#4caf50" stroke="#1d2b53" stroke-width="3"/>
      <ellipse cx="54" cy="74" rx="22" ry="13" fill="#c7f9cc"/>
      <path d="M70 26 L74 10 L80 24 Z M86 26 L94 12 L95 28 Z" fill="#fff3b0" stroke="#1d2b53" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="82" cy="44" r="22" fill="#4caf50" stroke="#1d2b53" stroke-width="3"/>`,
    front: `<path d="M100 48 q12 2 12 8 q-6 4 -14 2" fill="#4caf50" stroke="#1d2b53" stroke-width="2.5"/>
      <circle cx="106" cy="52" r="1.6" fill="#1d2b53"/>`,
    defaultFace: `
      <circle cx="84" cy="38" r="9" fill="#fff" stroke="#1d2b53" stroke-width="2.5"/>
      <circle cx="87" cy="39" r="4.5" fill="#1d2b53"/><circle cx="88.3" cy="37.5" r="1.5" fill="#fff"/>
      <circle cx="76" cy="54" r="4.5" fill="#ff8fab" opacity=".7"/>`,
    face: { cx: 82, cy: 44, r: 18 },
    ring: '#38b000',
  },
};

export function faceSlot(id: AvatarId) {
  return DEFS[id].face;
}

export function avatarSvg(id: AvatarId, faceImage?: string): string {
  const d = DEFS[id] ?? DEFS.bird;
  const { cx, cy, r } = d.face;
  const face = faceImage
    ? `<clipPath id="fc"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
       <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>
       <image href="${faceImage}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#fc)" preserveAspectRatio="xMidYMid slice"/>
       <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-width="3"/>
       <circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="none" stroke="${d.ring}" stroke-width="2.5"/>`
    : d.defaultFace;
  // The owl's beak sits inside its face slot, so it is hidden when a photo is shown.
  const front = faceImage && id === 'owl' ? '' : d.front;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 120 100" width="240" height="200">${d.body}${face}${front}</svg>`;
}

const urlCache = new Map<string, string>();

export function avatarDataUrl(id: AvatarId, faceImage?: string): string {
  const key = `${id}|${faceImage ?? ''}`;
  let url = urlCache.get(key);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvg(id, faceImage))}`;
    if (urlCache.size > 40) urlCache.clear();
    urlCache.set(key, url);
  }
  return url;
}

/** Loads the avatar (with face) as an image ready to draw on a canvas. */
export function loadAvatarImage(id: AvatarId, faceImage?: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = avatarDataUrl(id, faceImage);
  });
}
