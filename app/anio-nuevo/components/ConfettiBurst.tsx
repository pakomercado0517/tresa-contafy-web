'use client';

import { useEffect, useRef } from 'react';
import type { ConfettiPiece } from '@/lib/types/new-year';

const CONFETTI_COLORS = ['#c9a227', '#f0d78c', '#8b1e3f', '#c0c0c0', '#e8d5a3', '#ffffff'] as const;
const PIECE_COUNT = 140;

function createPiece(width: number, height: number): ConfettiPiece {
  const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)] ?? '#c9a227';
  return {
    x: Math.random() * width,
    y: -20 - Math.random() * height * 0.4,
    size: 6 + Math.random() * 8,
    color,
    speedY: 2.2 + Math.random() * 3.4,
    speedX: -1.6 + Math.random() * 3.2,
    rotation: Math.random() * Math.PI,
    rotationSpeed: -0.12 + Math.random() * 0.24,
    shape: Math.random() > 0.45 ? 'rect' : 'circle',
  };
}

export function ConfettiBurst() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      return;
    }

    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    let animationFrame = 0;
    let pieces: ConfettiPiece[] = [];

    const resize = (): void => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const spawn = (): void => {
      pieces = Array.from({ length: PIECE_COUNT }, () => createPiece(canvas.width, canvas.height));
    };

    const draw = (): void => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((piece) => {
        piece.y += piece.speedY;
        piece.x += piece.speedX;
        piece.rotation += piece.rotationSpeed;
        if (piece.y > canvas.height + 20) {
          piece.y = -16;
          piece.x = Math.random() * canvas.width;
        }

        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.rotation);
        context.fillStyle = piece.color;
        if (piece.shape === 'circle') {
          context.beginPath();
          context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
        }
        context.restore();
      });
      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    spawn();
    draw();
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-20" aria-hidden />;
}
