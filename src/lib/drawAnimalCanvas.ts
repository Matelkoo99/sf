import { CREATURE_LABEL, DieFace } from '../../shared/gameTypes';

/**
 * Draws crisp, painterly creature faces onto a square canvas for Three.js D12 dice decals.
 * Uses the exact same visual language as AnimalToken.tsx so 3D dice match the board perfectly.
 */
export function drawDieFaceTexture(
  face: DieFace,
  dieTheme: 'green' | 'red',
  size = 512,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // Background fill matched to die body color
  const bg = dieTheme === 'green' ? '#1c6941' : '#a93524';
  const rim = dieTheme === 'green' ? '#3fa16d' : '#de6855';
  const isPredator = face === 'fox' || face === 'wolf';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Inner pentagon-safe circular medallion (pentagon inradius in UV space is ~0.396)
  const radius = size * 0.315;
  const rimWidth = Math.round(size * 0.024);
  ctx.beginPath();
  ctx.arc(c, c, radius + rimWidth, 0, Math.PI * 2);
  ctx.fillStyle = isPredator ? '#2b130e' : rim;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(c, c, radius, 0, Math.PI * 2);
  ctx.fillStyle = isPredator ? (face === 'fox' ? '#f2d3bc' : '#d5d9de') : '#efe2c6';
  ctx.fill();
  ctx.lineWidth = Math.round(size * 0.015);
  ctx.strokeStyle = isPredator ? (face === 'fox' ? '#9a2f15' : '#252930') : dieTheme === 'green' ? '#124229' : '#731e12';
  ctx.stroke();

  // Draw creature icon inside upper portion of medallion (leaving room for bold label pill)
  ctx.save();
  const s = (radius * 1.32) / 100;
  ctx.translate(c - 50 * s, c - 60 * s);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (face) {
    case 'rabbit':
      // Ears
      fillStrokeEllipse(ctx, 40, 24, 5.8, 15, -0.2, '#c9a072', '#4a3118', 2.6);
      fillEllipse(ctx, 40, 25, 2.7, 9.5, -0.2, '#e7b6a8');
      fillStrokeEllipse(ctx, 58, 23, 5.8, 15.5, 0.24, '#b98e5e', '#4a3118', 2.6);
      fillEllipse(ctx, 58, 24, 2.7, 9.5, 0.24, '#e7b6a8');
      // Body & head
      fillStrokeEllipse(ctx, 50, 66, 18, 15, 0, '#c9a072', '#4a3118', 2.8);
      fillStrokeCircle(ctx, 50, 46, 15.5, '#d3ab7e', '#4a3118', 2.8);
      // Eyes
      fillCircle(ctx, 44, 44, 2.8, '#23160b');
      fillCircle(ctx, 56, 44, 2.8, '#23160b');
      fillCircle(ctx, 44.9, 43.1, 1, '#fff');
      fillCircle(ctx, 56.9, 43.1, 1, '#fff');
      // Nose
      ctx.beginPath();
      ctx.moveTo(46, 49);
      ctx.lineTo(54, 49);
      ctx.lineTo(50, 53.5);
      ctx.closePath();
      ctx.fillStyle = '#c86b6b';
      ctx.fill();
      ctx.strokeStyle = '#4a3118';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;

    case 'sheep':
      // Fluffy clouds
      fillStrokeCircle(ctx, 33, 54, 13, '#f5f1e6', '#5b5449', 2.6);
      fillStrokeCircle(ctx, 67, 54, 13, '#ebe5d6', '#5b5449', 2.6);
      fillStrokeCircle(ctx, 39, 38, 13, '#fbf8f0', '#5b5449', 2.6);
      fillStrokeCircle(ctx, 61, 38, 13, '#f4eee1', '#5b5449', 2.6);
      fillStrokeCircle(ctx, 50, 33, 13.5, '#fffdf8', '#5b5449', 2.6);
      fillStrokeCircle(ctx, 43, 64, 12, '#e9e2d2', '#5b5449', 2.6);
      fillStrokeCircle(ctx, 58, 64, 12, '#e4dccb', '#5b5449', 2.6);
      fillCircle(ctx, 50, 50, 18, '#faf6ec');
      // Ears
      fillStrokeEllipse(ctx, 32, 48, 7.5, 4, -0.3, '#4d453d', '#231f1b', 2.2);
      fillStrokeEllipse(ctx, 68, 48, 7.5, 4, 0.3, '#4d453d', '#231f1b', 2.2);
      // Face
      fillStrokeEllipse(ctx, 50, 51, 13, 15.5, 0, '#4f4841', '#231f1b', 2.8);
      fillStrokeCircle(ctx, 46, 36, 5.5, '#fffdf7', '#5b5449', 2);
      fillStrokeCircle(ctx, 54, 36, 5.5, '#fffdf7', '#5b5449', 2);
      fillCircle(ctx, 44.5, 49, 2.8, '#f5f0e2');
      fillCircle(ctx, 44.8, 49, 1.5, '#181310');
      fillCircle(ctx, 55.5, 49, 2.8, '#f5f0e2');
      fillCircle(ctx, 55.8, 49, 1.5, '#181310');
      break;

    case 'pig':
      // Ears
      fillStrokePoly(ctx, [[27, 38], [22, 19], [40, 28]], '#e89499', '#5e252e', 2.6);
      fillStrokePoly(ctx, [[73, 38], [78, 19], [60, 28]], '#df8288', '#5e252e', 2.6);
      // Round face
      fillStrokeEllipse(ctx, 50, 54, 26, 23, 0, '#f1a6aa', '#5e252e', 3);
      fillCircle(ctx, 38, 45, 3, '#2c1317');
      fillCircle(ctx, 62, 45, 3, '#2c1317');
      fillStrokeEllipse(ctx, 50, 58, 12.5, 9, 0, '#e5868d', '#5e252e', 2.5);
      fillEllipse(ctx, 45.5, 58, 2.3, 3.4, 0, '#5e252e');
      fillEllipse(ctx, 54.5, 58, 2.3, 3.4, 0, '#5e252e');
      break;

    case 'cow':
      // Horns
      fillStrokePoly(ctx, [[33, 31], [21, 16], [39, 25]], '#efe2c4', '#452f1c', 2.4);
      fillStrokePoly(ctx, [[67, 31], [79, 16], [61, 25]], '#efe2c4', '#452f1c', 2.4);
      // Ears
      fillStrokeEllipse(ctx, 25, 39, 9.5, 5, -0.22, '#6e482b', '#362213', 2.4);
      fillStrokeEllipse(ctx, 75, 39, 9.5, 5, 0.22, '#6e482b', '#362213', 2.4);
      // Head
      fillStrokePoly(ctx, [[31, 30], [69, 30], [66, 66], [50, 72], [34, 66]], '#f7f2e7', '#362213', 2.8);
      fillCircle(ctx, 39, 41, 8, '#6b4428');
      fillCircle(ctx, 61, 41, 7.5, '#5d391f');
      fillCircle(ctx, 40, 45, 3, '#1e130b');
      fillCircle(ctx, 60, 45, 3, '#1e130b');
      fillStrokeEllipse(ctx, 50, 61, 18.5, 12, 0, '#e8b3ab', '#452f1c', 2.6);
      fillEllipse(ctx, 43, 60, 2.8, 3.8, 0, '#452f1c');
      fillEllipse(ctx, 57, 60, 2.8, 3.8, 0, '#452f1c');
      break;

    case 'horse':
      // Mane
      fillStrokePoly(ctx, [[52, 16], [73, 24], [76, 52], [65, 79], [46, 76], [44, 28]], '#432512', '#241206', 2.6);
      // Ears
      fillStrokePoly(ctx, [[37, 25], [34, 11], [46, 21]], '#9e5e2e', '#361c0a', 2.4);
      fillStrokePoly(ctx, [[50, 22], [53, 9], [59, 22]], '#8b4e22', '#361c0a', 2.4);
      // Neck + Head
      fillStrokePoly(ctx, [[34, 48], [30, 82], [68, 82], [62, 40]], '#9e5e2e', '#361c0a', 2.6);
      fillStrokePoly(ctx, [[44, 20], [63, 28], [60, 47], [40, 66], [26, 61], [30, 44]], '#b36d37', '#361c0a', 2.6);
      fillStrokePoly(ctx, [[43, 25], [47, 27], [34, 55], [30, 52]], '#f7efe0', '#f7efe0', 0);
      fillStrokeEllipse(ctx, 30, 59, 7.5, 6.2, 0, '#4c2c16', '#241206', 2.2);
      fillCircle(ctx, 48, 37, 3.2, '#1f1108');
      fillCircle(ctx, 48.9, 36, 1.1, '#ffffff');
      ctx.beginPath();
      ctx.moveTo(34, 62);
      ctx.lineTo(58, 43);
      ctx.strokeStyle = '#d4922a';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      break;

    case 'fox':
      fillStrokePoly(ctx, [[24, 38], [21, 13], [44, 28]], '#d95a29', '#531b09', 2.8);
      fillStrokePoly(ctx, [[76, 38], [79, 13], [56, 28]], '#c74e20', '#531b09', 2.8);
      fillStrokePoly(ctx, [[50, 23], [80, 49], [50, 80], [20, 49]], '#e0652f', '#531b09', 3);
      fillStrokePoly(ctx, [[21, 49], [49, 64], [50, 79]], '#faf0dc', '#faf0dc', 0);
      fillStrokePoly(ctx, [[79, 49], [51, 64], [50, 79]], '#f3e6cb', '#f3e6cb', 0);
      ctx.beginPath();
      ctx.moveTo(34, 44);
      ctx.lineTo(45, 48);
      ctx.moveTo(66, 44);
      ctx.lineTo(55, 48);
      ctx.strokeStyle = '#241109';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      fillCircle(ctx, 40, 50, 2.8, '#241109');
      fillCircle(ctx, 60, 50, 2.8, '#241109');
      fillStrokePoly(ctx, [[43, 72], [57, 72], [50, 81]], '#261712', '#180d09', 1.8);
      break;

    case 'wolf':
      fillStrokePoly(ctx, [[25, 36], [23, 12], [44, 26]], '#515862', '#191c20', 2.8);
      fillStrokePoly(ctx, [[75, 36], [77, 12], [56, 26]], '#464c55', '#191c20', 2.8);
      fillStrokePoly(
        ctx,
        [[50, 22], [73, 34], [82, 49], [71, 58], [74, 69], [50, 83], [26, 69], [29, 58], [18, 49], [27, 34]],
        '#5d646f',
        '#191c20',
        3,
      );
      fillStrokePoly(ctx, [[32, 54], [50, 49], [68, 54], [58, 76], [50, 81], [42, 76]], '#cfd4da', '#cfd4da', 0);
      ctx.beginPath();
      ctx.moveTo(33, 42);
      ctx.lineTo(46, 47);
      ctx.moveTo(67, 42);
      ctx.lineTo(54, 47);
      ctx.strokeStyle = '#17191d';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      fillEllipse(ctx, 40.5, 47.5, 3.4, 2.5, 0, '#f0ae34');
      fillEllipse(ctx, 59.5, 47.5, 3.4, 2.5, 0, '#f0ae34');
      fillStrokePoly(ctx, [[43, 60], [57, 60], [50, 69]], '#1d2025', '#1d2025', 1);
      fillStrokePoly(ctx, [[42, 71], [45, 78], [48, 72]], '#ffffff', '#1d2025', 1);
      fillStrokePoly(ctx, [[58, 71], [55, 78], [52, 72]], '#ffffff', '#1d2025', 1);
      break;
  }
  ctx.restore();

  // Large, extra-bold Polish label on a high-contrast rounded banner (stays strictly inside pentagon inradius)
  const labelText = CREATURE_LABEL[face].toUpperCase();
  const maxBannerTextW = size * 0.44;
  let labelFontSize = Math.round(size * 0.082);
  ctx.font = `800 ${labelFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  while (ctx.measureText(labelText).width > maxBannerTextW && labelFontSize > Math.round(size * 0.055)) {
    labelFontSize -= 2;
    ctx.font = `800 ${labelFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  }

  const textWidth = ctx.measureText(labelText).width;
  const padX = Math.round(size * 0.042);
  const pillW = Math.max(textWidth + padX * 2, size * 0.30);
  const pillH = Math.round(labelFontSize * 1.48);
  const pillX = c - pillW / 2;
  const pillY = c + radius * 0.62 - pillH / 2;
  const pillR = pillH / 2;

  ctx.beginPath();
  ctx.moveTo(pillX + pillR, pillY);
  ctx.lineTo(pillX + pillW - pillR, pillY);
  ctx.arcTo(pillX + pillW, pillY, pillX + pillW, pillY + pillR, pillR);
  ctx.lineTo(pillX + pillW, pillY + pillH - pillR);
  ctx.arcTo(pillX + pillW, pillY + pillH, pillX + pillW - pillR, pillY + pillH, pillR);
  ctx.lineTo(pillX + pillR, pillY + pillH);
  ctx.arcTo(pillX, pillY + pillH, pillX, pillY + pillH - pillR, pillR);
  ctx.lineTo(pillX, pillY + pillR);
  ctx.arcTo(pillX, pillY, pillX + pillR, pillY, pillR);
  ctx.closePath();

  ctx.fillStyle = isPredator
    ? face === 'fox'
      ? '#7a1c08'
      : '#171a1f'
    : dieTheme === 'green'
    ? '#0f3d26'
    : '#6e1b10';
  ctx.fill();
  ctx.lineWidth = Math.round(size * 0.011);
  ctx.strokeStyle = isPredator ? (face === 'fox' ? '#fce5d4' : '#e5e7eb') : '#faf3e4';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fffcf5';
  ctx.fillText(labelText, c, pillY + pillH / 2 + 1);

  return canvas;
}

export function drawK6FaceTexture(value: 1 | 2 | 4, size = 256): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#cf8d26';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#754709';
  ctx.lineWidth = 18;
  ctx.strokeRect(16, 16, size - 32, size - 32);

  ctx.fillStyle = '#efe2c6';
  ctx.fillRect(28, 28, size - 56, size - 56);

  ctx.font = '700 120px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = value === 4 ? '#9e2e1e' : value === 2 ? '#8f5210' : '#1e5c3a';
  ctx.fillText(String(value), c, c - 6);

  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#3f2c15';
  ctx.fillText('PASTWISKO', c, size - 52);

  return canvas;
}

function fillCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function fillStrokeCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string,
  lw: number,
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function fillEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  color: string,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function fillStrokeEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  fill: string,
  stroke: string,
  lw: number,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function fillStrokePoly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string,
  stroke: string,
  lw: number,
) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
