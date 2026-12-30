export const subscriptionQueryKey = ['subscription'] as const;

export function availablePlansQueryKey(
  billing: 'monthly' | 'annual'
): readonly ['subscription', 'available-plans', 'monthly' | 'annual'] {
  return ['subscription', 'available-plans', billing];
}

export const profilesQueryKey = ['profiles'] as const;

export const currentUserQueryKey = ['current-user'] as const;

export const dashboardHomeQueryKey = ['dashboard-home'] as const;

export function metricsRangeTotalsQueryKey(
  profileId: string | undefined,
  año: number,
  mesHasta: number,
  regimenFiscal: string | undefined
): readonly [
  'dashboard-home',
  'metrics-range-totals',
  string | undefined,
  number,
  number,
  string | undefined,
] {
  return ['dashboard-home', 'metrics-range-totals', profileId, año, mesHasta, regimenFiscal];
}

export function metricsTrendQueryKey(
  profileId: string | undefined,
  año: number,
  periodView: string,
  mes: number | undefined,
  regimenFiscal: string | undefined
): readonly [
  'metrics-trend',
  string | undefined,
  number,
  string,
  number | undefined,
  string | undefined,
] {
  return ['metrics-trend', profileId, año, periodView, mes, regimenFiscal];
}
