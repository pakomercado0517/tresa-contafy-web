export interface NewYearCountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export type NewYearPhase = 'countdown' | 'finale' | 'celebration';

export type NewYearPreviewMode = 'final' | 'saludo';

export interface NewYearClockState {
  phase: NewYearPhase;
  remaining: NewYearCountdownParts;
  targetYear: number;
}

export interface NewYearCountdownScreenProps {
  previewMode: NewYearPreviewMode | null;
}

export interface NewYearCountdownUnitProps {
  label: string;
  value: string;
}

export interface NewYearCountdownBoardProps {
  remaining: NewYearCountdownParts;
}

export interface NewYearBrandMarkProps {
  compact?: boolean;
}

export interface NewYearPageProps {
  searchParams: Promise<{ vista?: string }>;
}

export interface ZonedDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface ConfettiPiece {
  x: number;
  y: number;
  size: number;
  color: string;
  speedY: number;
  speedX: number;
  rotation: number;
  rotationSpeed: number;
  shape: 'rect' | 'circle';
}
