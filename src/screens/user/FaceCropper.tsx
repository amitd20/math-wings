import { useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';

const VIEW = 260; // preview circle size (CSS px)
const OUT = 160; // stored image size

interface Props {
  file: File;
  onDone: (dataUrl: string) => void;
  onCancel: () => void;
  onError: () => void;
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* fall back below */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/** Pan (drag) + zoom (slider / pinch / wheel) inside a circle, then export a 160×160 JPEG. */
export function FaceCropper({ file, onDone, onCancel, onError }: Props) {
  const t = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<ImageBitmap | HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  useEffect(() => {
    let alive = true;
    decode(file)
      .then((i) => alive && setImg(i))
      .catch(() => alive && onErrorRef.current());
    return () => {
      alive = false;
    };
  }, [file]);

  /** Draws the image so it covers a square of `size` px at the current zoom/offset. */
  const drawTo = (ctx: CanvasRenderingContext2D, size: number) => {
    if (!img) return;
    const base = size / Math.min(img.width, img.height);
    const s = base * zoom;
    const k = size / VIEW;
    const w = img.width * s;
    const h = img.height * s;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, size / 2 - w / 2 + offset.x * k, size / 2 - h / 2 + offset.y * k, w, h);
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = VIEW * dpr;
    c.height = VIEW * dpr;
    drawTo(c.getContext('2d')!, VIEW * dpr);
  });

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(Math.min(4, Math.max(1, (pinchStart.current.zoom * d) / pinchStart.current.dist)));
    } else if (pointers.current.size === 1) {
      setOffset((o) => ({ x: o.x + cur.x - prev.x, y: o.y + cur.y - prev.y }));
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
  };

  const exportFace = () => {
    const c = document.createElement('canvas');
    c.width = OUT;
    c.height = OUT;
    drawTo(c.getContext('2d')!, OUT);
    onDone(c.toDataURL('image/jpeg', 0.8));
  };

  return (
    <div className="cropper">
      <p>{t('user.cropTitle')}</p>
      <div
        className="crop-circle"
        style={{ width: VIEW, height: VIEW }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={(e) => setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY * 0.002)))}
      >
        <canvas ref={canvasRef} style={{ width: VIEW, height: VIEW }} />
      </div>
      <label className="zoom-row">
        <span>{t('user.zoom')}</span>
        <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
      </label>
      <div className="button-row">
        <button className="btn primary" disabled={!img} onClick={exportFace}>
          ✓ {t('user.useFace')}
        </button>
        <button className="btn ghost" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
}
