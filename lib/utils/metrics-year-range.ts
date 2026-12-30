import { getCurrentMonthYearInAppTimezone } from '@/lib/utils/app-calendar';

export interface YearToDateRangeBounds {
  mesDesde: number;
  añoDesde: number;
  mesHasta: number;
  añoHasta: number;
}

/**
 * Rango enero–corte para el acumulado anual del dashboard.
 * Año actual: hasta el mes en curso. Año anterior: enero–diciembre.
 */
export function getYearToDateMetricsRange(año: number): YearToDateRangeBounds {
  const { mes: currentMonth, año: currentYear } = getCurrentMonthYearInAppTimezone();
  const mesHasta = año < currentYear ? 12 : año === currentYear ? currentMonth : 12;

  return {
    mesDesde: 1,
    añoDesde: año,
    mesHasta,
    añoHasta: año,
  };
}
