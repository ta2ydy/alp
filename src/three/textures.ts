import * as THREE from 'three';
import { KitPatternId } from '../types/game';

function setupColorTexture(canvas: HTMLCanvasElement, anisotropy: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWaferPitchTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm golden crispy wafer base
  ctx.fillStyle = '#e7a94e';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mowed-pitch style alternating golden stripes
  ctx.fillStyle = 'rgba(255, 226, 156, 0.18)';
  ctx.fillRect(0, 0, 256, 512);

  // Crispy wafer grid ridges
  const step = 32;
  for (let x = 0; x <= 512; x += step) {
    ctx.fillStyle = 'rgba(146, 76, 18, 0.25)';
    ctx.fillRect(x, 0, 3, 512);
    ctx.fillStyle = 'rgba(255, 240, 195, 0.28)';
    ctx.fillRect(x + 3, 0, 2, 512);
  }
  for (let y = 0; y <= 512; y += step) {
    ctx.fillStyle = 'rgba(146, 76, 18, 0.25)';
    ctx.fillRect(0, y, 512, 3);
    ctx.fillStyle = 'rgba(255, 240, 195, 0.28)';
    ctx.fillRect(0, y + 3, 512, 2);
  }

  return setupColorTexture(canvas, anisotropy, 12, 8);
}

export function createPitchLinesTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 640);

  // Creamy white sugar icing pitch lines
  ctx.strokeStyle = '#fff9f2';
  ctx.fillStyle = '#fff9f2';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const padX = 28;
  const padY = 24;
  const w = 1024 - padX * 2;
  const h = 640 - padY * 2;

  // Outer boundary
  ctx.strokeRect(padX, padY, w, h);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(512, padY);
  ctx.lineTo(512, padY + h);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(512, 320, 82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 320, 10, 0, Math.PI * 2);
  ctx.fill();

  // Left penalty box & goal box
  ctx.strokeRect(padX, 155, 148, 330);
  ctx.strokeRect(padX, 232, 58, 176);
  ctx.beginPath();
  ctx.arc(padX + 108, 320, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + 108, 320, 68, -0.68, 0.68);
  ctx.stroke();

  // Right penalty box & goal box
  ctx.strokeRect(1024 - padX - 148, 155, 148, 330);
  ctx.strokeRect(1024 - padX - 58, 232, 58, 176);
  ctx.beginPath();
  ctx.arc(1024 - padX - 108, 320, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1024 - padX - 108, 320, 68, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  // Corner arcs
  const r = 24;
  ctx.beginPath();
  ctx.arc(padX, padY, r, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX, padY + h, r, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + w, padY, r, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + w, padY + h, r, Math.PI, Math.PI * 1.5);
  ctx.stroke();

  return setupColorTexture(canvas, anisotropy);
}

export function createChocolateRiverTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3e1b0d');
  grad.addColorStop(0.3, '#5c2a14');
  grad.addColorStop(0.5, '#73371b');
  grad.addColorStop(0.75, '#522410');
  grad.addColorStop(1, '#36160a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Flowing caramel/milk-chocolate swirls
  ctx.strokeStyle = 'rgba(218, 138, 72, 0.34)';
  ctx.lineWidth = 10;
  for (let row = 0; row < 5; row++) {
    const yBase = 28 + row * 50;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const y = yBase + Math.sin((x / 512) * Math.PI * 4 + row) * 12;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return setupColorTexture(canvas, anisotropy, 6, 1);
}

export function createCandyCaneTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff7f7';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#ef233c';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 28, 0);
    ctx.lineTo(i + 28 + 256, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }

  return setupColorTexture(canvas, anisotropy, 1, 4);
}

export function createWaferBlockTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2b75b';
  ctx.fillRect(0, 0, 256, 256);

  // Cream filling stripe across middle
  ctx.fillStyle = '#fff1d0';
  ctx.fillRect(0, 108, 256, 40);

  // Crispy waffle grid
  ctx.strokeStyle = 'rgba(138, 69, 14, 0.38)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  return setupColorTexture(canvas, anisotropy);
}

export function createIceCreamTexture(chocolateCoated: boolean, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (chocolateCoated) {
    ctx.fillStyle = '#4a210f';
    ctx.fillRect(0, 0, 512, 256);

    // Glossy melted chocolate swirls & fiery caramel streaks
    const swirlColors = ['#6b3117', '#8c441f', '#d97706', '#f59e0b'];
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = swirlColors[i % swirlColors.length];
      ctx.beginPath();
      ctx.ellipse(
        (i * 47) % 512,
        (i * 73) % 256,
        24 + (i % 15),
        9 + (i % 6),
        (i * 0.4) % Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else {
    // Rich vanilla bean scoop base
    ctx.fillStyle = '#fff6df';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle cream swirl
    ctx.fillStyle = 'rgba(253, 230, 180, 0.55)';
    for (let y = 0; y < 256; y += 36) {
      ctx.fillRect(0, y, 512, 14);
    }

    // Colorful sugar sprinkles
    const sprinkleColors = ['#ec4899', '#38bdf8', '#22c55e', '#f59e0b', '#a855f7'];
    for (let i = 0; i < 90; i++) {
      const x = (i * 59 + 17) % 500;
      const y = (i * 83 + 23) % 244;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i * 0.7) % Math.PI);
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.fillRect(-6, -2.5, 12, 5);
      ctx.restore();
    }
  }

  return setupColorTexture(canvas, anisotropy);
}

export function createJerseyTexture(
  jerseyNumber: number,
  primaryHex: string,
  secondaryHex: string,
  anisotropy: number,
  pattern: KitPatternId = 'classic'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'striped') {
    // Çubuklu: crisp vertical stripes
    ctx.fillStyle = secondaryHex;
    const stripeWidth = 36;
    for (let x = 22; x < 256; x += stripeWidth * 2) {
      ctx.fillRect(x, 0, stripeWidth, 256);
    }
  } else if (pattern === 'halved') {
    // Parçalı: half & half split
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(128, 0, 128, 256);
  } else if (pattern === 'hoops') {
    // Yatay çizgili: horizontal hoops
    ctx.fillStyle = secondaryHex;
    const bandH = 38;
    for (let y = 26; y < 256; y += bandH * 2) {
      ctx.fillRect(0, y, 256, bandH);
    }
  } else if (pattern === 'sash') {
    // Çapraz kuşak: diagonal sash
    ctx.fillStyle = secondaryHex;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(66, 0);
    ctx.lineTo(256, 190);
    ctx.lineTo(256, 256);
    ctx.lineTo(190, 256);
    ctx.lineTo(0, 66);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'chevron') {
    // V şevron: bold chest V stripe
    ctx.fillStyle = secondaryHex;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.lineTo(128, 134);
    ctx.lineTo(256, 32);
    ctx.lineTo(256, 86);
    ctx.lineTo(128, 188);
    ctx.lineTo(0, 86);
    ctx.closePath();
    ctx.fill();
  } else {
    // Classic: clean center trim & hem
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(112, 0, 32, 256);
  }

  // Bottom hem accent trim
  ctx.fillStyle = secondaryHex;
  ctx.fillRect(0, 230, 256, 26);

  // Back & front jersey badge/number shield for crisp readability on any pattern
  ctx.fillStyle = 'rgba(15, 10, 28, 0.56)';
  ctx.beginPath();
  ctx.roundRect(72, 58, 112, 112, 18);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#140c24';
  ctx.lineWidth = 6;
  ctx.font = '900 76px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const numStr = String(jerseyNumber);
  ctx.strokeText(numStr, 128, 118);
  ctx.fillText(numStr, 128, 118);

  return setupColorTexture(canvas, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 8, 28, 0.55)');
  grad.addColorStop(0.55, 'rgba(20, 8, 28, 0.25)');
  grad.addColorStop(1, 'rgba(20, 8, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
