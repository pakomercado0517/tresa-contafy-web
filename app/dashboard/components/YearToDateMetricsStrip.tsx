import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { YEAR_TO_DATE_METRICS_SUBTOTAL_CAPTION } from '@/lib/constants/metrics-copy';
import type { MetricsRangeTotalsResponse } from '@/lib/types/metrics';
import { formatCurrency } from '@/lib/utils/format';

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

interface YearToDateMetricItem {
  label: string;
  amount: number;
  isNegative?: boolean;
}

interface YearToDateMetricsStripProps {
  año: number;
  mesHasta: number;
  totals?: MetricsRangeTotalsResponse;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
}

function YearToDateMetricCell({ label, amount, isNegative = false }: YearToDateMetricItem) {
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground mb-0.5 text-xs font-medium tracking-wider uppercase">
        {label}
      </p>
      <p
        className={`text-lg font-semibold tabular-nums md:text-xl ${
          isNegative ? 'text-destructive' : ''
        }`}
      >
        {formatCurrency(amount)}
      </p>
    </div>
  );
}

function YearToDateMetricsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="bg-muted h-16 animate-pulse rounded-md" />
      <div className="bg-muted h-16 animate-pulse rounded-md" />
    </div>
  );
}

export function YearToDateMetricsStrip({
  año,
  mesHasta,
  totals,
  isLoading = false,
  errorMessage = null,
  onRetry,
}: YearToDateMetricsStripProps) {
  const monthLabel = MONTHS_ES[mesHasta - 1] ?? String(mesHasta);
  const flujo = totals?.flujo;
  const devengado = totals?.devengado;
  const flujoNeto = flujo?.flujo_neto ?? 0;
  const resultadoDevengado = devengado?.resultado_devengado ?? 0;

  return (
    <section data-tour="metrics-year-to-date" className="w-full space-y-3">
      <div>
        <h2 className="text-base font-semibold tracking-tight">Acumulado {año}</h2>
        <p className="text-muted-foreground text-sm">Enero – {monthLabel}</p>
        <p className="text-muted-foreground mt-0.5 text-xs leading-snug">
          {YEAR_TO_DATE_METRICS_SUBTOTAL_CAPTION}
        </p>
      </div>

      <Card className="border-border bg-card w-full py-4 shadow-sm">
        <CardContent className="space-y-4 px-4 md:px-5">
          {isLoading && !totals ? (
            <YearToDateMetricsSkeleton />
          ) : errorMessage ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-destructive text-sm">{errorMessage}</p>
              {onRetry ? (
                <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                  Reintentar
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                  Flujo de efectivo
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                  <YearToDateMetricCell
                    label="Ingresos cobrados"
                    amount={flujo?.ingresos_cobrados ?? 0}
                  />
                  <YearToDateMetricCell
                    label="Egresos pagados"
                    amount={flujo?.egresos_pagados ?? 0}
                  />
                  <YearToDateMetricCell
                    label="Flujo neto"
                    amount={flujoNeto}
                    isNegative={flujoNeto < 0}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                  Devengado
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                  <YearToDateMetricCell
                    label="Ingresos facturados"
                    amount={devengado?.ingresos_devengados ?? 0}
                  />
                  <YearToDateMetricCell
                    label="Egresos registrados"
                    amount={devengado?.egresos_devengados ?? 0}
                  />
                  <YearToDateMetricCell
                    label="Resultado"
                    amount={resultadoDevengado}
                    isNegative={resultadoDevengado < 0}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
