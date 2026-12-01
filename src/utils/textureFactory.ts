import * as THREE from 'three';
import { LetterItem, SealPalette } from '../data/letters';

export interface SealColors {
  main: string;
  dark: string;
  highlight: string;
  hex: number;
}

export const SEAL_PALETTES: Record<SealPalette, SealColors> = {
  crimson: { main: '#9e1b24', dark: '#54080e', highlight: '#e04f5a', hex: 0x9e1b24 },
  gold: { main: '#b88328', dark: '#664309', highlight: '#f5cf76', hex: 0xc28b2c },
  royal: { main: '#4f2882', dark: '#260e47', highlight: '#9c6ee0', hex: 0x562c8c },
  emerald: { main: '#16694a', dark: '#083623', highlight: '#4ec999', hex: 0x187350 },
  rose: { main: '#9c2d5b', dark: '#4f102b', highlight: '#e673a3', hex: 0xa33160 },
  sapphire: { main: '#1b498c', dark: '#0b2247', highlight: '#5c97eb', hex: 0x1e5099 },
};

function addPaperGrain(ctx: CanvasRenderingContext2D, w: number, h: number, intensity = 10) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * intensity;
    d[i] = Math.min(255, Math.max(0, d[i] + n));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Textura frontal do envelope individual
 */
export function createEnvelopeFrontTexture(
  letter: LetterItem,
  recipientName: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(512, 340, 60, 512, 340, 620);
  grad.addColorStop(0, '#fcf6ea');
  grad.addColorStop(0.7, '#f2e5ce');
  grad.addColorStop(1, '#e2ceb0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 680);

  addPaperGrain(ctx, 1024, 680, 9);

  ctx.strokeStyle = 'rgba(184, 136, 56, 0.62)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 968, 624);

  ctx.strokeStyle = 'rgba(184, 136, 56, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, 944, 600);

  const corners = [
    [40, 40, 1, 1],
    [984, 40, -1, 1],
    [40, 640, 1, -1],
    [984, 640, -1, -1],
  ];
  ctx.strokeStyle = 'rgba(175, 126, 48, 0.72)';
  ctx.lineWidth = 2.5;
  corners.forEach(([cx, cy, sx, sy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(28, 8);
    ctx.moveTo(8, 8);
    ctx.lineTo(8, 28);
    ctx.stroke();
    ctx.restore();
  });

  // Top-right Vintage Celestial Stamp
  ctx.save();
  ctx.translate(855, 72);
  ctx.fillStyle = '#182142';
  ctx.fillRect(0, 0, 102, 124);
  ctx.strokeStyle = '#d4a44c';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 90, 112);

  ctx.fillStyle = '#f5d27a';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 26 : 8;
    const px = 51 + Math.cos(angle) * r;
    const py = 54 + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.font = '600 11px Georgia, serif';
  ctx.fillStyle = '#ebd08f';
  ctx.textAlign = 'center';
  ctx.fillText('ESTELAR', 51, 104);

  ctx.strokeStyle = 'rgba(148, 102, 39, 0.48)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = -105; x <= 20; x += 6) {
      const y = 36 + row * 22 + Math.sin(x * 0.14) * 5;
      if (x === -105) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Top-left Sender Label
  ctx.fillStyle = 'rgba(116, 82, 38, 0.78)';
  ctx.font = '600 21px "Cinzel", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('REMETENTE', 68, 96);

  ctx.fillStyle = '#2d1e0c';
  ctx.font = 'italic 600 34px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(letter.senderName, 68, 138, 650);

  if (letter.senderRole) {
    ctx.fillStyle = 'rgba(120, 86, 42, 0.85)';
    ctx.font = '500 22px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(letter.senderRole, 68, 168);
  }

  // Center Recipient Calligraphy
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(145, 103, 44, 0.82)';
  ctx.font = '600 22px "Cinzel", Georgia, serif';
  ctx.fillText('ESPECIALMENTE PARA', 512, 336);

  ctx.fillStyle = '#241607';
  ctx.font = 'italic 700 68px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(recipientName, 512, 412);

  ctx.strokeStyle = 'rgba(184, 136, 56, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 444);
  ctx.lineTo(704, 444);
  ctx.stroke();

  ctx.fillStyle = '#c4913a';
  ctx.beginPath();
  ctx.moveTo(512, 436);
  ctx.lineTo(522, 444);
  ctx.lineTo(512, 452);
  ctx.lineTo(502, 444);
  ctx.closePath();
  ctx.fill();

  if (letter.dateLabel) {
    ctx.fillStyle = 'rgba(130, 94, 46, 0.72)';
    ctx.font = '600 20px "Cinzel", Georgia, serif';
    ctx.fillText(letter.dateLabel.toUpperCase(), 512, 594);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createEnvelopeBackPocketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 680);

  ctx.save();
  ctx.shadowColor = 'rgba(20, 11, 2, 0.34)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ebd9bc';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(540, 362);
  ctx.lineTo(0, 680);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(189, 140, 58, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(20, 11, 2, 0.34)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#efe0c6';
  ctx.beginPath();
  ctx.moveTo(1024, 0);
  ctx.lineTo(484, 362);
  ctx.lineTo(1024, 680);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(189, 140, 58, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(20, 11, 2, 0.4)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = -5;
  const botGrad = ctx.createLinearGradient(0, 290, 0, 680);
  botGrad.addColorStop(0, '#faf2e4');
  botGrad.addColorStop(1, '#e4cfa9');
  ctx.fillStyle = botGrad;
  ctx.beginPath();
  ctx.moveTo(0, 680);
  ctx.lineTo(452, 322);
  ctx.quadraticCurveTo(512, 288, 572, 322);
  ctx.lineTo(1024, 680);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(189, 140, 58, 0.62)';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createFlapOuterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#e8d5b5');
  grad.addColorStop(0.5, '#f5ebd8');
  grad.addColorStop(1, '#fcf6ea');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  addPaperGrain(ctx, 512, 512, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFlapInnerLiningTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#0d1533');
  grad.addColorStop(1, '#1d2b5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(242, 201, 107, 0.25)';
  ctx.lineWidth = 1.2;
  const pts: [number, number][] = [];
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    pts.push([x, y]);
    ctx.fillStyle = `rgba(255, 222, 138, ${0.4 + Math.random() * 0.6})`;
    ctx.beginPath();
    ctx.arc(x, y, Math.random() * 2.2 + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 18; i++) {
    const a = pts[i];
    const b = pts[(i + 3) % pts.length];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 150) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaxSealTexture(monogram: string, palette: SealPalette = 'crimson'): THREE.CanvasTexture {
  const colors = SEAL_PALETTES[palette] || SEAL_PALETTES.crimson;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  ctx.save();
  ctx.translate(256, 256);
  ctx.beginPath();
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wobble =
      Math.sin(a * 5) * 9 +
      Math.cos(a * 8 + 1.2) * 6 +
      Math.sin(a * 13 + 0.5) * 3.5;
    const r = 228 + wobble;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const outerGrad = ctx.createRadialGradient(-45, -55, 25, 0, 0, 245);
  outerGrad.addColorStop(0, colors.highlight);
  outerGrad.addColorStop(0.5, colors.main);
  outerGrad.addColorStop(0.88, colors.dark);
  outerGrad.addColorStop(1, '#1f0508');
  ctx.fillStyle = outerGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 174, 0, Math.PI * 2);
  ctx.lineWidth = 18;
  ctx.strokeStyle = colors.dark;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-4, -5, 174, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = colors.highlight;
  ctx.stroke();

  const innerGrad = ctx.createRadialGradient(20, 25, 10, 0, 0, 162);
  innerGrad.addColorStop(0, colors.main);
  innerGrad.addColorStop(1, colors.dark);
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 160, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 70; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * 210;
    ctx.fillStyle = `rgba(255, 218, 128, ${Math.random() * 0.35})`;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, Math.random() * 2.2 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = '700 185px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(15, 3, 5, 0.72)';
  ctx.fillText(monogram, 5, 14);

  const letterGrad = ctx.createLinearGradient(-70, -90, 75, 95);
  letterGrad.addColorStop(0, '#ffe49e');
  letterGrad.addColorStop(0.45, '#e0a948');
  letterGrad.addColorStop(1, colors.highlight);
  ctx.fillStyle = letterGrad;
  ctx.fillText(monogram, 0, 8);

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSealCrackGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  const core = ctx.createRadialGradient(0, 0, 4, 0, 0, 195);
  core.addColorStop(0, 'rgba(255, 252, 224, 0.95)');
  core.addColorStop(0.25, 'rgba(255, 206, 92, 0.65)');
  core.addColorStop(1, 'rgba(255, 160, 30, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 195, 0, Math.PI * 2);
  ctx.fill();

  const branches = 9;
  for (let b = 0; b < branches; b++) {
    let angle = (b / branches) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
    let x = 0;
    let y = 0;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const segs = 7;
    for (let s = 1; s <= segs; s++) {
      angle += (Math.random() - 0.5) * 0.45;
      const len = 26 + Math.random() * 10;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
    }
    ctx.shadowColor = '#ffaa1d';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#fff9d6';
    ctx.lineWidth = 5.5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStarGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 255, 245, 1)');
  grad.addColorStop(0.18, 'rgba(255, 226, 148, 0.88)');
  grad.addColorStop(0.48, 'rgba(235, 168, 66, 0.28)');
  grad.addColorStop(1, 'rgba(235, 168, 66, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.save();
  ctx.translate(64, 64);
  for (let r = 0; r < 2; r++) {
    ctx.rotate((r * Math.PI) / 2);
    const flare = ctx.createLinearGradient(-60, 0, 60, 0);
    flare.addColorStop(0, 'rgba(255, 245, 210, 0)');
    flare.addColorStop(0.5, 'rgba(255, 252, 235, 0.85)');
    flare.addColorStop(1, 'rgba(255, 245, 210, 0)');
    ctx.fillStyle = flare;
    ctx.fillRect(-60, -2.2, 120, 4.4);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Texturas Reais em Azul-Meia-Noite & Folha de Ouro 24k para a GRANDE CARTA FINAL DA SQUAD!
 */
export function createGrandEnvelopeFrontTexture(recipientName: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(512, 340, 40, 512, 340, 640);
  grad.addColorStop(0, '#1a234d');
  grad.addColorStop(0.6, '#0e1430');
  grad.addColorStop(1, '#060919');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 680);

  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(255, 219, 130, ${0.15 + Math.random() * 0.45})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 1024, Math.random() * 680, Math.random() * 2 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#f5cf76';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 976, 632);

  ctx.strokeStyle = 'rgba(245, 207, 118, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, 948, 604);

  ctx.strokeStyle = 'rgba(245, 207, 118, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, 928, 584);

  ctx.fillStyle = '#e5b95c';
  ctx.font = '600 22px "Cinzel", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CARTA SUPREMA • TODOS JUNTOS', 72, 98);

  ctx.fillStyle = '#fff6dc';
  ctx.font = '800 36px "Montserrat", sans-serif';
  ctx.fillText('SQUAD NINJA', 72, 144);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3ca6e';
  ctx.font = '600 24px "Cinzel", Georgia, serif';
  ctx.fillText('GRANDE FINAL ESPECIALMENTE PARA', 512, 318);

  const goldTextGrad = ctx.createLinearGradient(312, 350, 712, 435);
  goldTextGrad.addColorStop(0, '#ffe8a3');
  goldTextGrad.addColorStop(0.5, '#ffffff');
  goldTextGrad.addColorStop(1, '#e8b349');
  ctx.fillStyle = goldTextGrad;
  ctx.font = 'italic 700 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(recipientName, 512, 412);

  ctx.strokeStyle = '#f5cf76';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(260, 452);
  ctx.lineTo(764, 452);
  ctx.stroke();

  ctx.fillStyle = '#f5cf76';
  ctx.font = '600 21px "Cinzel", Georgia, serif';
  ctx.fillText('CLIQUE PARA ABRIR A HOMENAGEM DA SQUAD', 512, 588);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createGrandEnvelopeBackPocketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 680);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#111838';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(540, 362);
  ctx.lineTo(0, 680);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e5b857';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#141d42';
  ctx.beginPath();
  ctx.moveTo(1024, 0);
  ctx.lineTo(484, 362);
  ctx.lineTo(1024, 680);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e5b857';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = -5;
  const botGrad = ctx.createLinearGradient(0, 290, 0, 680);
  botGrad.addColorStop(0, '#1a2554');
  botGrad.addColorStop(1, '#0b1026');
  ctx.fillStyle = botGrad;
  ctx.beginPath();
  ctx.moveTo(0, 680);
  ctx.lineTo(452, 322);
  ctx.quadraticCurveTo(512, 288, 572, 322);
  ctx.lineTo(1024, 680);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f5cf76';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createGrandFlapOuterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#0d132e');
  grad.addColorStop(0.6, '#18234f');
  grad.addColorStop(1, '#23316b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#f5cf76';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 508);
  ctx.lineTo(512, 0);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
