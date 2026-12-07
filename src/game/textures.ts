import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createTrackBedTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Warm sandy-brown gravel ballast base (matches classic Subway Surfers track bed)
  ctx.fillStyle = '#5a4a3c';
  ctx.fillRect(0, 0, 512, 512);

  // Ballast pebble noise
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 2.5;
    const shade = 65 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${shade + 12}, ${shade}, ${shade - 12})`;
    ctx.fillRect(x, y, r, r);
  }

  // Darker ballast channel down center of each lane
  const laneCenters = [85, 256, 427];
  laneCenters.forEach((cx) => {
    const grad = ctx.createLinearGradient(cx - 65, 0, cx + 65, 0);
    grad.addColorStop(0, 'rgba(30,22,16,0.35)');
    grad.addColorStop(0.25, 'rgba(30,22,16,0.0)');
    grad.addColorStop(0.75, 'rgba(30,22,16,0.0)');
    grad.addColorStop(1, 'rgba(30,22,16,0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 65, 0, 130, 512);
  });

  // Wooden sleepers (ties) across each of the 3 lanes
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH + 14;
    laneCenters.forEach((cx) => {
      // Shadow under tie
      ctx.fillStyle = 'rgba(20,14,10,0.55)';
      ctx.fillRect(cx - 64, y + 4, 128, 18);
      // Wood sleeper
      ctx.fillStyle = '#4e3524';
      ctx.fillRect(cx - 62, y, 124, 16);
      // Wood grain highlight
      ctx.fillStyle = '#6c4b34';
      ctx.fillRect(cx - 60, y + 2, 120, 4);
      // Rail tie plates
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 46, y - 1, 14, 18);
      ctx.fillRect(cx + 32, y - 1, 14, 18);
    });
  }

  return finalizeTexture(c, maxAniso, 1, 2);
}

export function createBrickViaductTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Iconic warm terracotta orange-red viaduct brick
  ctx.fillStyle = '#c84b26';
  ctx.fillRect(0, 0, 512, 512);

  const brickH = 24;
  const brickW = 64;
  for (let row = 0; row < 512 / brickH; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < 512 / brickW + 1; col++) {
      const x = col * brickW + offset;
      const y = row * brickH;
      const v = Math.floor((Math.random() - 0.5) * 20);
      ctx.fillStyle = `rgb(${212 + v}, ${78 + Math.floor(v * 0.6)}, ${36 + Math.floor(v * 0.4)})`;
      ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
      // Subtle top highlight
      ctx.fillStyle = 'rgba(255,205,160,0.14)';
      ctx.fillRect(x + 2, y + 2, brickW - 4, 3);
    }
  }
  return finalizeTexture(c, maxAniso, 2, 1);
}

export function createTrainSideTexture(
  maxAniso: number,
  variant: 'blue_yellow' | 'green_orange' | 'red_white' | 'graffiti',
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const palettes = {
    blue_yellow: { body: '#090d16', stripe: '#334155', trim: '#020617', roof: '#1e293b' },
    green_orange: { body: '#0b0f17', stripe: '#1e293b', trim: '#475569', roof: '#1e293b' },
    red_white: { body: '#080b12', stripe: '#27272a', trim: '#52525b', roof: '#18181b' },
    graffiti: { body: '#0f172a', stripe: '#1e293b', trim: '#334155', roof: '#1e293b' },
  };
  const pal = palettes[variant];

  // Main car body
  ctx.fillStyle = pal.body;
  ctx.fillRect(0, 0, 512, 256);

  // Corrugated lower skirt
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 200, 512, 56);
  for (let y = 204; y < 252; y += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, y, 512, 3);
  }

  // Signature horizontal racing stripe
  ctx.fillStyle = pal.stripe;
  ctx.fillRect(0, 146, 512, 34);
  ctx.fillStyle = pal.trim;
  ctx.fillRect(0, 140, 512, 6);
  ctx.fillRect(0, 180, 512, 6);

  // Passenger windows + sliding doors
  for (let i = 0; i < 4; i++) {
    const bx = 24 + i * 122;
    // Door frame
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    ctx.fillRect(bx, 34, 42, 160);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx + 6, 46, 30, 56);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(bx + 9, 49, 24, 50);

    // Wide passenger window next to door
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx + 52, 46, 54, 52);
    const wGrad = ctx.createLinearGradient(0, 48, 0, 96);
    wGrad.addColorStop(0, '#bae6fd');
    wGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = wGrad;
    ctx.fillRect(bx + 56, 50, 46, 44);
    // Window glass reflection diagonal
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(bx + 62, 50);
    ctx.lineTo(bx + 76, 50);
    ctx.lineTo(bx + 62, 94);
    ctx.lineTo(bx + 56, 94);
    ctx.closePath();
    ctx.fill();
  }

  // Graffiti spray accents on graffiti variant
  if (variant === 'graffiti') {
    const blobs = ['#f43f5e', '#facc15', '#22d3ee', '#a855f7'];
    blobs.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(80 + i * 110, 160 + (i % 2) * 15, 28, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('SURF!', 160, 178);
  }

  return finalizeTexture(c, maxAniso, 1, 1);
}

export function createHazardStripeTexture(maxAniso: number, primary = '#ef4444', secondary = '#f8fafc'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = primary;
  for (let x = -128; x < 384; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x - 32, 128);
    ctx.lineTo(x - 64, 128);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(c, maxAniso, 2, 1);
}

export function createRampChevronTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 22;
  for (let y = 32; y < 260; y += 64) {
    ctx.beginPath();
    ctx.moveTo(24, y + 28);
    ctx.lineTo(128, y - 16);
    ctx.lineTo(232, y + 28);
    ctx.stroke();
  }
  return finalizeTexture(c, maxAniso, 1, 2);
}

export function createBuildingTexture(maxAniso: number, wallColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  const isBlack = wallColor.toLowerCase().startsWith('#0') || wallColor.toLowerCase().startsWith('#1');

  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal floor ledges
  ctx.fillStyle = isBlack ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
  for (let y = 0; y < 512; y += 85) {
    ctx.fillRect(0, y, 256, 6);
  }

  // Stylized windows with high-contrast black/white frames
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 26 + col * 74;
      const wy = 24 + row * 92;
      // Frame
      ctx.fillStyle = isBlack ? '#e2e8f0' : '#0f172a';
      ctx.fillRect(wx - 3, wy - 3, 52, 62);
      // Glass
      const lit = (row + col) % 3 === 0;
      ctx.fillStyle = isBlack ? (lit ? '#fef08a' : '#334155') : lit ? '#cbd5e1' : '#1e293b';
      ctx.fillRect(wx, wy, 46, 56);
      // Mullion
      ctx.fillStyle = isBlack ? '#0f172a' : '#f8fafc';
      ctx.fillRect(wx + 21, wy, 4, 56);
      ctx.fillRect(wx, wy + 26, 46, 4);
    }
  }
  return finalizeTexture(c, maxAniso, 1, 1);
}

export function createBackTagTexture(tag: string, bg: string, fg: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Spray emblem badge on hoodie back
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.roundRect(28, 60, 200, 120, 24);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, 128, 124);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
