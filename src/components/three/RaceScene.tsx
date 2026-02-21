'use client';

import { useRef, useEffect, useCallback } from 'react';
import { LOBSTERS } from '@/lib/constants';
import { RaceStatus } from '@/lib/types';

interface RaceSceneProps {
  positions: number[];
  raceStatus: RaceStatus;
  winner: number | null;
}

const PIXEL = 3; // scale factor for pixel art
const LANE_HEIGHT = 64;
const LANE_PADDING = 8;
const TRACK_MARGIN_LEFT = 60;
const TRACK_MARGIN_RIGHT = 40;
const HEADER_HEIGHT = 30;

// Pixel art lobster sprite data (facing right)
// Each row is a line of the sprite, each number is a color index:
// 0=transparent, 1=dark outline, 2=main body, 3=light highlight, 4=claw accent, 5=eye, 6=leg dark
const LOBSTER_SPRITE = [
  // antennae (rows 0-3)
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0],
  // head + eyes (rows 4-6)
  [0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,2,2,1,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,2,3,2,5,2,1,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,1,2,2,3,2,2,2,2,1,0,0,0,0],
  // claws top (rows 7-9)
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,4,4,1,0,0,1,4,1,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,1,4,2,4,1,0,1,4,2,4,1],
  [0,0,0,0,0,0,0,0,0,0,0,0,1,4,2,2,4,1,1,4,2,2,1,0],
  // body main (rows 10-15)
  [0,0,1,1,1,1,1,1,1,1,1,1,2,2,3,2,2,2,2,2,1,1,0,0],
  [0,1,2,2,3,2,2,3,2,2,3,2,2,3,2,2,2,1,1,1,0,0,0,0],
  [1,2,2,3,2,2,3,2,2,3,2,2,3,2,2,2,1,0,0,0,0,0,0,0],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1,0,0,0,0,0,0,0,0],
  [0,1,2,2,1,2,2,1,2,2,1,2,2,2,1,0,0,0,0,0,0,0,0,0],
  [0,0,1,1,0,1,1,0,1,1,0,1,1,1,0,0,0,0,0,0,0,0,0,0],
  // tail fan (rows 16-19)
  [1,2,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,2,3,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,2,2,3,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
];

const SPRITE_W = LOBSTER_SPRITE[0].length;
const SPRITE_H = LOBSTER_SPRITE.length;

// Bubble sprite (small)
const BUBBLE_SPRITE = [
  [0,1,1,0],
  [1,3,0,1],
  [1,0,0,1],
  [0,1,1,0],
];

interface Bubble {
  x: number;
  y: number;
  speed: number;
  size: number;
  wobble: number;
  phase: number;
}

function getColorPalette(hexColor: string): Record<number, string> {
  // Parse hex to RGB
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);

  return {
    1: `rgb(${Math.floor(r * 0.3)}, ${Math.floor(g * 0.3)}, ${Math.floor(b * 0.3)})`, // dark outline
    2: hexColor, // main body
    3: `rgb(${Math.min(255, Math.floor(r * 1.4))}, ${Math.min(255, Math.floor(g * 1.4))}, ${Math.min(255, Math.floor(b * 1.4))})`, // highlight
    4: `rgb(${Math.min(255, Math.floor(r * 1.2))}, ${Math.min(255, Math.floor(g * 0.8))}, ${Math.min(255, Math.floor(b * 0.6))})`, // claw accent
    5: '#111111', // eye
    6: `rgb(${Math.floor(r * 0.5)}, ${Math.floor(g * 0.5)}, ${Math.floor(b * 0.5)})`, // leg dark
  };
}

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  sprite: number[][],
  palette: Record<number, string>,
  x: number,
  y: number,
  scale: number,
  flipX = false,
) {
  const w = sprite[0].length;
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < w; col++) {
      const colorIdx = sprite[row][col];
      if (colorIdx === 0) continue;
      const color = palette[colorIdx];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawCol = flipX ? (w - 1 - col) : col;
      ctx.fillRect(
        Math.floor(x + drawCol * scale),
        Math.floor(y + row * scale),
        scale,
        scale,
      );
    }
  }
}

function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size: number,
) {
  ctx.save();
  ctx.font = `bold ${size}px "Press Start 2P", "Courier New", monospace`;
  ctx.fillStyle = color;
  ctx.imageSmoothingEnabled = false;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export default function RaceScene({ positions, raceStatus, winner }: RaceSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubblesRef = useRef<Bubble[]>([]);
  const frameRef = useRef(0);
  const animFrameRef = useRef<number>(0);

  const initBubbles = useCallback((canvasW: number, canvasH: number) => {
    const bubbles: Bubble[] = [];
    for (let i = 0; i < 20; i++) {
      bubbles.push({
        x: Math.random() * canvasW,
        y: Math.random() * canvasH,
        speed: 0.3 + Math.random() * 0.7,
        size: 1 + Math.floor(Math.random() * 3),
        wobble: Math.random() * Math.PI * 2,
        phase: Math.random() * 100,
      });
    }
    bubblesRef.current = bubbles;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const container = canvas.parentElement;
    if (!container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      initBubbles(rect.width, rect.height);
    };

    resize();
    window.addEventListener('resize', resize);

    return () => window.removeEventListener('resize', resize);
  }, [initBubbles]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      frameRef.current++;
      const frame = frameRef.current;
      const w = canvas.width;
      const h = canvas.height;

      ctx.imageSmoothingEnabled = false;

      // === BACKGROUND: ocean gradient ===
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0a2a4a');
      grad.addColorStop(0.3, '#0e3b5e');
      grad.addColorStop(0.7, '#164e78');
      grad.addColorStop(1, '#1a5a8a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // === WATER CAUSTIC LINES (subtle pixel pattern) ===
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#88ccff';
      for (let i = 0; i < 30; i++) {
        const cx = ((i * 97 + frame * 0.3) % (w + 100)) - 50;
        const cy = ((i * 53 + Math.sin(frame * 0.02 + i) * 20) % h);
        ctx.fillRect(cx, cy, 60 + (i % 3) * 20, 2);
      }
      ctx.globalAlpha = 1;

      const trackW = w - TRACK_MARGIN_LEFT - TRACK_MARGIN_RIGHT;
      const totalLaneH = LANE_HEIGHT + LANE_PADDING;
      const trackH = totalLaneH * 6 + LANE_PADDING;
      const trackY = (h - trackH) / 2 + HEADER_HEIGHT / 2;

      // === SANDY TRACK BACKGROUND ===
      // Pixelated sand texture
      ctx.fillStyle = '#c2b280';
      ctx.fillRect(TRACK_MARGIN_LEFT - 10, trackY - 5, trackW + 20, trackH + 10);

      // Sand texture pixels
      ctx.globalAlpha = 0.15;
      for (let i = 0; i < 200; i++) {
        const sx = TRACK_MARGIN_LEFT + ((i * 73) % trackW);
        const sy = trackY + ((i * 47) % trackH);
        ctx.fillStyle = i % 3 === 0 ? '#a09060' : '#d4c490';
        ctx.fillRect(sx, sy, PIXEL, PIXEL);
      }
      ctx.globalAlpha = 1;

      // === LANE LINES ===
      for (let i = 0; i <= 6; i++) {
        const ly = trackY + i * totalLaneH;
        ctx.fillStyle = '#8a7a50';
        // Dashed pixel line
        for (let dx = 0; dx < trackW; dx += PIXEL * 4) {
          ctx.fillRect(TRACK_MARGIN_LEFT + dx, ly, PIXEL * 2, PIXEL);
        }
      }

      // === LANE NUMBERS ===
      for (let i = 0; i < 6; i++) {
        const ly = trackY + i * totalLaneH + totalLaneH / 2;
        drawPixelText(ctx, `${i + 1}`, 10, ly + 5, '#ffffff88', 14);
      }

      // === START LINE ===
      ctx.fillStyle = '#ffffff';
      for (let sy = trackY; sy < trackY + trackH; sy += PIXEL * 2) {
        ctx.fillRect(TRACK_MARGIN_LEFT, sy, PIXEL * 2, PIXEL);
      }
      drawPixelText(ctx, 'START', TRACK_MARGIN_LEFT - 5, trackY - 10, '#ffffff', 10);

      // === FINISH LINE (checkered) ===
      const finishX = w - TRACK_MARGIN_RIGHT;
      for (let sy = 0; sy < Math.floor(trackH / (PIXEL * 2)); sy++) {
        for (let sx = 0; sx < 3; sx++) {
          const isWhite = (sy + sx) % 2 === 0;
          ctx.fillStyle = isWhite ? '#ffffff' : '#222222';
          ctx.fillRect(
            finishX - sx * PIXEL * 2,
            trackY + sy * PIXEL * 2,
            PIXEL * 2,
            PIXEL * 2,
          );
        }
      }
      drawPixelText(ctx, 'FINISH', finishX - 35, trackY - 10, '#ef4444', 10);

      // === SEAWEED decorations ===
      const seaweedPositions = [
        TRACK_MARGIN_LEFT + 50, TRACK_MARGIN_LEFT + 180,
        TRACK_MARGIN_LEFT + 350, TRACK_MARGIN_LEFT + 500,
      ];
      for (const sx of seaweedPositions) {
        const swayOffset = Math.sin(frame * 0.03 + sx) * 3;
        // Draw simple pixel seaweed
        for (let seg = 0; seg < 5; seg++) {
          ctx.fillStyle = seg % 2 === 0 ? '#2d6a4f' : '#40916c';
          ctx.fillRect(
            sx + swayOffset * (seg / 5),
            trackY + trackH + 8 - seg * PIXEL * 2,
            PIXEL * 2,
            PIXEL * 2,
          );
        }
        // Second blade
        for (let seg = 0; seg < 4; seg++) {
          ctx.fillStyle = seg % 2 === 0 ? '#40916c' : '#52b788';
          ctx.fillRect(
            sx + 6 + swayOffset * 0.7 * (seg / 4),
            trackY + trackH + 8 - seg * PIXEL * 2,
            PIXEL * 2,
            PIXEL * 2,
          );
        }
      }

      // === LOBSTERS ===
      const isRacing = raceStatus === 'RACING';
      const lobsterScale = PIXEL;

      for (let i = 0; i < 6; i++) {
        const progress = positions[i] ?? 0;
        const laneY = trackY + i * totalLaneH + LANE_PADDING + 8;
        const lobsterX = TRACK_MARGIN_LEFT + (progress / 100) * (trackW - SPRITE_W * lobsterScale);

        const palette = getColorPalette(LOBSTERS[i].hexColor);

        // Walking animation: slight vertical bob
        let bobY = 0;
        if (isRacing) {
          bobY = Math.sin(frame * 0.3 + i * 2) * 2;
        }

        // Winner celebration: bigger bounce
        if (winner === i) {
          bobY = Math.abs(Math.sin(frame * 0.15)) * -8;
        }

        drawPixelSprite(ctx, LOBSTER_SPRITE, palette, lobsterX, laneY + bobY, lobsterScale);

        // Draw name label below lobster
        drawPixelText(
          ctx,
          LOBSTERS[i].name,
          lobsterX,
          laneY + SPRITE_H * lobsterScale + 12 + bobY,
          LOBSTERS[i].hexColor,
          8,
        );

        // Racing dust particles
        if (isRacing && progress > 2 && progress < 98) {
          ctx.globalAlpha = 0.4;
          for (let p = 0; p < 3; p++) {
            const dustX = lobsterX - 5 - Math.random() * 15;
            const dustY = laneY + SPRITE_H * lobsterScale - 5 + Math.random() * 10;
            ctx.fillStyle = '#c2b28088';
            ctx.fillRect(dustX, dustY, PIXEL, PIXEL);
          }
          ctx.globalAlpha = 1;
        }
      }

      // === BUBBLES ===
      const bubblePalette: Record<number, string> = {
        1: '#4499cc',
        3: '#aaddff',
      };

      for (const bubble of bubblesRef.current) {
        bubble.y -= bubble.speed;
        bubble.wobble += 0.02;
        const bx = bubble.x + Math.sin(bubble.wobble) * 8;

        if (bubble.y < -20) {
          bubble.y = h + 10;
          bubble.x = Math.random() * w;
        }

        ctx.globalAlpha = 0.4;
        drawPixelSprite(ctx, BUBBLE_SPRITE, bubblePalette, bx, bubble.y, bubble.size * PIXEL);
        ctx.globalAlpha = 1;
      }

      // === WINNER BANNER ===
      if (winner !== null && raceStatus === 'FINISHED') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(w / 2 - 160, 20, 320, 50);

        // Pixel border
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(w / 2 - 160, 20, 320, PIXEL);
        ctx.fillRect(w / 2 - 160, 67, 320, PIXEL);
        ctx.fillRect(w / 2 - 160, 20, PIXEL, 50);
        ctx.fillRect(w / 2 + 160 - PIXEL, 20, PIXEL, 50);

        drawPixelText(
          ctx,
          `${LOBSTERS[winner].name} WINS!`,
          w / 2 - 100,
          52,
          '#fbbf24',
          14,
        );
      }

      // === COUNTDOWN ===
      if (raceStatus === 'COUNTDOWN') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, w, h);
        drawPixelText(ctx, 'GET READY...', w / 2 - 80, h / 2, '#fbbf24', 16);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [positions, raceStatus, winner, initBubbles]);

  return (
    <div style={{ width: '100%', height: '100%', background: '#0a2a4a' }}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          imageRendering: 'pixelated',
          display: 'block',
        }}
      />
    </div>
  );
}
