'use client';

import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ClipboardList, Copy, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DashboardListItemCard } from '@/components/common/DashboardListItemCard';
import {
  DashboardListDesktop,
  DashboardListMobile,
} from '@/components/common/dashboard-list-responsive';
import { DashboardUpdatingOverlay } from '@/components/common/DashboardUpdatingOverlay';
import { EmptyState } from '@/components/common/EmptyState';
import { TableRowsSkeleton } from '@/components/common/skeletons/TableRowsSkeleton';
import { getExpensesDiotClient } from '@/lib/api/expenses.client';
import type { DiotReport, DiotSinRfc, DiotSupplierRow } from '@/lib/types/expenses';
import { formatCurrency } from '@/lib/utils/format';

const PROFILE_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DIOT_PERIOD_FORMATTER = new Intl.DateTimeFormat('es-MX', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

interface ExpensesDiotSectionProps {
  profileId: string;
  mes: number;
  año: number;
}

function formatDiotPeriod(mes: number, año: number): string {
  const formatted = DIOT_PERIOD_FORMATTER.format(new Date(Date.UTC(año, mes - 1, 1)));
  return formatted.charAt(0).toLocaleUpperCase('es-MX') + formatted.slice(1);
}

function formatFacturaCount(count: number): string {
  if (count === 1) return '1 factura';
  return `${count.toLocaleString('es-MX')} facturas`;
}

function getMissingRfcMessage(sinRfc: DiotSinRfc): string {
  const amount = formatCurrency(sinRfc.total_sin_iva);
  if (sinRfc.num_facturas === 1) {
    return `Hay 1 gasto sin RFC por ${amount}. No se puede incluir en la declaración hasta que tenga RFC. Sigue en el listado de gastos.`;
  }
  return `Hay ${sinRfc.num_facturas.toLocaleString('es-MX')} gastos sin RFC que suman ${amount}. No se pueden incluir en la declaración hasta que tengan RFC. Siguen en el listado de gastos.`;
}

async function copyRfc(rfc: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(rfc);
    toast.success('RFC copiado', { description: rfc });
  } catch {
    toast.error('No se pudo copiar el RFC');
  }
}

function CopyRfcButton({ rfc, compact = false }: { rfc: string; compact?: boolean }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? 'icon-sm' : 'sm'}
      className="text-muted-foreground"
      aria-label={`Copiar RFC ${rfc}`}
      onClick={() => {
        void copyRfc(rfc);
      }}
    >
      <Copy />
      {compact ? null : 'Copiar RFC'}
    </Button>
  );
}

function DiotSupplierCards({ rows }: { rows: DiotSupplierRow[] }) {
  return (
    <DashboardListMobile>
      {rows.map((row) => (
        <DashboardListItemCard
          key={row.rfc_emisor}
          title={row.nombre_emisor ?? 'Sin nombre'}
          subtitle={<span className="font-mono">{row.rfc_emisor}</span>}
          meta={formatFacturaCount(row.num_facturas)}
          amount={formatCurrency(row.total_sin_iva)}
          actions={<CopyRfcButton rfc={row.rfc_emisor} />}
        />
      ))}
    </DashboardListMobile>
  );
}

function DiotSupplierTable({ rows }: { rows: DiotSupplierRow[] }) {
  return (
    <DashboardListDesktop>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-36">RFC</TableHead>
            <TableHead className="min-w-48">Proveedor</TableHead>
            <TableHead className="min-w-28 text-right">Facturas</TableHead>
            <TableHead className="min-w-36 text-right">Importe sin IVA</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Copiar RFC</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.rfc_emisor}>
              <TableCell className="font-mono text-xs">{row.rfc_emisor}</TableCell>
              <TableCell>
                <p className="max-w-80 truncate" title={row.nombre_emisor ?? 'Sin nombre'}>
                  {row.nombre_emisor ?? 'Sin nombre'}
                </p>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {row.num_facturas.toLocaleString('es-MX')}
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                {formatCurrency(row.total_sin_iva)}
              </TableCell>
              <TableCell className="text-right">
                <CopyRfcButton rfc={row.rfc_emisor} compact />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DashboardListDesktop>
  );
}

function DiotReportBody({ report }: { report: DiotReport }) {
  const periodLabel = formatDiotPeriod(report.periodo.mes, report.periodo.año);
  const hasSuppliers = report.data.length > 0;
  const hasMissingRfc = report.sin_rfc.num_facturas > 0;

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">
        Importes sin IVA de facturas PUE, PPD y gastos manuales de {periodLabel}. Los
        complementos de pago no se suman: el valor ya está en la factura original. El reporte usa
        el perfil, el mes y el año del encabezado.
      </p>

      {hasMissingRfc ? (
        <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100">
          <TriangleAlert />
          <AlertTitle>Gastos sin RFC</AlertTitle>
          <AlertDescription>{getMissingRfcMessage(report.sin_rfc)}</AlertDescription>
        </Alert>
      ) : null}

      {hasSuppliers ? (
        <>
          <DiotSupplierCards rows={report.data} />
          <DiotSupplierTable rows={report.data} />
        </>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title="Sin proveedores para este periodo"
          description={
            hasMissingRfc
              ? 'Los gastos de este mes no tienen RFC, así que no hay importe para capturar en la DIOT.'
              : 'Cuando registres gastos con RFC en este mes, aquí verás el importe sin IVA de cada proveedor.'
          }
          variant="empty"
          compact
        />
      )}

      <div className="border-border flex items-center justify-between gap-3 border-t pt-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Total sin IVA a reportar</p>
          <p className="text-muted-foreground text-xs">Suma de los proveedores con RFC</p>
        </div>
        <p className="shrink-0 text-lg font-semibold tabular-nums">
          {formatCurrency(report.total_sin_iva)}
        </p>
      </div>
    </div>
  );
}

export function ExpensesDiotSection({ profileId, mes, año }: ExpensesDiotSectionProps) {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const hasProfile = PROFILE_UUID_REGEX.test(profileId);
  const periodLabel = formatDiotPeriod(mes, año);

  const { data, error, isLoading, isFetching, isError, refetch } = useQuery<DiotReport, Error>({
    queryKey: ['expenses', 'diot', profileId, mes, año],
    queryFn: () => getExpensesDiotClient({ profileId, mes, año }),
    enabled: isOpen && hasProfile,
  });

  const isUpdating = isFetching && data != null;

  return (
    <section className="bg-card min-w-0 overflow-hidden rounded-lg border">
      <button
        type="button"
        className="hover:bg-muted/40 flex w-full items-center gap-3 px-4 py-3 text-left"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
          <ClipboardList className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Declaración DIOT</span>
          <span className="text-muted-foreground block text-xs">
            Importe sin IVA por proveedor · {periodLabel}
          </span>
        </span>
        <ChevronDown
          className={`text-muted-foreground size-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen ? (
        <div id={panelId} className="relative border-t px-4 py-4">
          {hasProfile ? null : (
            <p className="text-muted-foreground text-sm">
              Selecciona un perfil. La DIOT se consulta por empresa, con el mes y el año del
              encabezado.
            </p>
          )}

          {hasProfile && isLoading ? (
            <TableRowsSkeleton rows={4} columnWidths={['w-36', 'w-48', 'w-24', 'w-32']} />
          ) : null}

          {hasProfile && isError && data == null ? (
            <div className="space-y-3">
              <p className="text-destructive text-sm" role="alert">
                {error?.message || 'No se pudo cargar la información de la DIOT.'}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Reintentar
              </Button>
            </div>
          ) : null}

          {data ? <DiotReportBody report={data} /> : null}
          {isUpdating ? <DashboardUpdatingOverlay /> : null}
        </div>
      ) : null}
    </section>
  );
}
