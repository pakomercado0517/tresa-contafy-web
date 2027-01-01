'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'motion/react';
import {
  NEW_YEAR_BRAND_NAME,
  getNewYearClockState,
  padCountdownUnit,
} from '@/lib/utils/new-year-countdown';
import type {
  NewYearBrandMarkProps,
  NewYearCountdownBoardProps,
  NewYearCountdownScreenProps,
  NewYearCountdownUnitProps,
} from '@/lib/types/new-year';
import { ConfettiBurst } from './ConfettiBurst';

const CLOCK_TICK_MS = 100;

function CountdownUnit({ label, value }: NewYearCountdownUnitProps) {
  return (
    <div className="flex min-w-[4.6rem] flex-col items-center sm:min-w-[6.5rem]">
      <span
        className="font-[family-name:var(--font-nye-display)] text-5xl font-semibold tracking-[0.08em] text-[#b8860b] tabular-nums sm:text-7xl md:text-8xl"
        aria-hidden
      >
        {value}
      </span>
      <span className="mt-2 text-[0.68rem] font-medium tracking-[0.28em] text-[#8b1e3f] uppercase sm:text-xs">
        {label}
      </span>
    </div>
  );
}

function CountdownBoard({ remaining }: NewYearCountdownBoardProps) {
  return (
    <div
      className="flex flex-wrap items-end justify-center gap-3 sm:gap-6"
      role="timer"
      aria-live="polite"
      aria-atomic="true"
      aria-label={`Faltan ${remaining.days} días, ${remaining.hours} horas, ${remaining.minutes} minutos y ${remaining.seconds} segundos`}
    >
      {remaining.days > 0 ? (
        <>
          <CountdownUnit label="Días" value={padCountdownUnit(remaining.days)} />
          <span className="mb-8 hidden text-4xl text-[#c9a227] sm:inline" aria-hidden>
            :
          </span>
        </>
      ) : null}
      <CountdownUnit label="Horas" value={padCountdownUnit(remaining.hours)} />
      <span className="mb-8 hidden text-4xl text-[#c9a227] sm:inline" aria-hidden>
        :
      </span>
      <CountdownUnit label="Minutos" value={padCountdownUnit(remaining.minutes)} />
      <span className="mb-8 hidden text-4xl text-[#c9a227] sm:inline" aria-hidden>
        :
      </span>
      <CountdownUnit label="Segundos" value={padCountdownUnit(remaining.seconds)} />
    </div>
  );
}

function BrandMark({ compact = false }: NewYearBrandMarkProps) {
  return (
    <Image
      src="/logotipo-tresa-anio-nuevo.png"
      alt={NEW_YEAR_BRAND_NAME}
      width={220}
      height={220}
      priority
      className={
        compact
          ? 'h-24 w-24 rounded-[1.35rem] object-cover sm:h-28 sm:w-28'
          : 'h-36 w-36 rounded-[1.85rem] object-cover sm:h-44 sm:w-44'
      }
    />
  );
}

export function NewYearCountdownScreen({ previewMode }: NewYearCountdownScreenProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [previewSeconds, setPreviewSeconds] = useState<number>(10);
  const [hasPreviewFinished, setHasPreviewFinished] = useState<boolean>(false);

  useEffect(() => {
    const tick = (): void => {
      setNowMs(Date.now());
    };
    tick();
    const intervalId = window.setInterval(tick, CLOCK_TICK_MS);
    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (previewMode !== 'final') {
      return;
    }

    let remainingSeconds = 10;
    const intervalId = window.setInterval(() => {
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        window.clearInterval(intervalId);
        setPreviewSeconds(0);
        setHasPreviewFinished(true);
        return;
      }
      setPreviewSeconds(remainingSeconds);
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [previewMode]);

  if (nowMs === null) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6">
        <BrandMark />
        <p className="mt-6 text-sm tracking-[0.24em] text-[#8b1e3f] uppercase">
          Cargando cuenta regresiva
        </p>
      </main>
    );
  }

  const clock = getNewYearClockState(new Date(nowMs));
  const isPreviewCelebration = previewMode === 'saludo' || hasPreviewFinished;
  const isPreviewFinale = previewMode === 'final' && !hasPreviewFinished;
  const finaleSecond = isPreviewFinale
    ? previewSeconds
    : Math.min(10, Math.max(1, Math.ceil(clock.remaining.totalMs / 1000)));

  if (clock.phase === 'finale' || isPreviewFinale) {
    return (
      <LazyMotion features={domAnimation}>
        <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-6 pt-36 pb-20">
          <div className="absolute top-6 flex flex-col items-center sm:top-8">
            <BrandMark compact />
            <p className="mt-3 text-xs tracking-[0.34em] text-[#8b1e3f] uppercase">
              Últimos segundos
            </p>
          </div>
          <AnimatePresence mode="wait">
            <m.p
              key={finaleSecond}
              initial={{ scale: 0.72, opacity: 0.55 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.18, opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="font-[family-name:var(--font-nye-display)] text-[8.5rem] leading-none font-bold text-[#6f4e08] tabular-nums sm:text-[12rem] md:text-[14rem]"
              aria-live="assertive"
            >
              {finaleSecond}
            </m.p>
          </AnimatePresence>
          <p className="absolute bottom-10 text-sm tracking-[0.22em] text-[#6b5b3a] uppercase">
            Horario del Centro de México
          </p>
        </main>
      </LazyMotion>
    );
  }

  if (clock.phase === 'celebration' || isPreviewCelebration) {
    return (
      <LazyMotion features={domAnimation}>
        <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-6 text-center">
          <ConfettiBurst />
          <div className="relative z-10 flex flex-col items-center">
            <BrandMark />
            <m.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mt-4 text-xs tracking-[0.34em] text-[#8b1e3f] uppercase"
            >
              {NEW_YEAR_BRAND_NAME}
            </m.p>
            <m.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="mt-4 max-w-4xl font-[family-name:var(--font-nye-serif)] text-5xl leading-tight font-semibold text-[#1c1917] sm:text-7xl"
            >
              ¡Feliz Año Nuevo {clock.targetYear}!
            </m.h1>
            <div className="mt-6 h-px w-28 bg-[#c9a227]" />
            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.25 }}
              className="mt-6 max-w-xl text-lg text-[#5c5346] sm:text-xl"
            >
              {NEW_YEAR_BRAND_NAME} te desea un año lleno de luz, salud y nuevos comienzos.
            </m.p>
          </div>
        </main>
      </LazyMotion>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-6 py-12 text-center">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(201,162,39,0.16),_transparent_42%),radial-gradient(circle_at_bottom,_rgba(139,30,63,0.08),_transparent_38%)]"
        aria-hidden
      />
      <div className="relative z-10 flex w-full max-w-5xl flex-col items-center">
        <BrandMark />
        <p className="mt-2 text-xs tracking-[0.34em] text-[#8b1e3f] uppercase">
          {NEW_YEAR_BRAND_NAME}
        </p>
        <h1 className="mt-5 font-[family-name:var(--font-nye-serif)] text-4xl font-semibold text-[#1c1917] sm:text-5xl">
          Cuenta regresiva {clock.targetYear}
        </h1>
        <p className="mt-3 max-w-lg text-base text-[#5c5346]">
          El Año Nuevo llega a la medianoche, en horario del Centro de México.
        </p>
        <div className="mt-10 w-full rounded-[2rem] border border-[#ead9a8] bg-white/80 px-4 py-8 shadow-[0_18px_50px_rgba(184,134,11,0.08)] sm:px-10">
          <CountdownBoard remaining={clock.remaining} />
        </div>
        <p className="mt-8 text-xs tracking-[0.22em] text-[#8a7a58] uppercase">
          America/Mexico_City · UTC−6
        </p>
      </div>
    </main>
  );
}
