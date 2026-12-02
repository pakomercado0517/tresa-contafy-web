'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronDown, FileDown, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DashboardUpdatingOverlay } from '@/components/common/DashboardUpdatingOverlay';
import { EmptyState } from '@/components/common/EmptyState';
import { TableRowsSkeleton } from '@/components/common/skeletons/TableRowsSkeleton';
import { ApiError } from '@/lib/api/client';
import {
  getExpensesDiotBatchClient,
  postExpensesDiotBatchClient,
} from '@/lib/api/expenses.client';
import {
  buildDiotBatchFile,
  diotBatchFileName,
  readDiotBatchErrorMessage,
  upsertDiotAjuste,
} from '@/lib/diot/diot-batch-file';
import type { DiotBatchAjuste, DiotBatchExcluidos, DiotBatchReport } from '@/lib/types/diot-batch';
import { formatCurrency } from '@/lib/utils/format';
import { ExpensesDiotBatchRows, buildDiotAjusteFromFila } from './ExpensesDiotBatchRows';

const PROFILE_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PERCENT_DEBOUNCE_MS = 400;

const DIOT_PERIOD_FORMATTER = new Intl.DateTimeFormat('es-MX', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

interface ExpensesDiotBatchSectionProps {
  profileId: string;
  mes: number;
  año: number;
}

function formatDiotPeriod(mes: number, año: number): string {
  const formatted = DIOT_PERIOD_FORMATTER.format(new Date(Date.UTC(año, mes - 1, 1)));
  return formatted.charAt(0).toLocaleUpperCase('es-MX') + formatted.slice(1);
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return readDiotBatchErrorMessage(error.data);
  return 'No se pudo calcular el archivo DIOT.';
}

function parsePercent(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return null;
  return parsed;
}

function excluidoMessages(excluidos: DiotBatchExcluidos): string[] {
  const messages: string[] = [];
  if (excluidos.sin_rfc.num_documentos > 0) {
    const amount = formatCurrency(Number(excluidos.sin_rfc.total_sin_iva));
    messages.push(
      excluidos.sin_rfc.num_documentos === 1
        ? `Hay 1 gasto sin RFC por ${amount}. No entra al archivo hasta que tenga RFC.`
        : `Hay ${excluidos.sin_rfc.num_documentos.toLocaleString('es-MX')} gastos sin RFC que suman ${amount}. No entran al archivo hasta que tengan RFC.`
    );
  }
  if (excluidos.ppd_sin_complemento.num_documentos > 0) {
    messages.push(
      'Hay facturas PPD de este mes sin complemento de pago. No entran a la DIOT hasta el mes en que se paguen.'
    );
  }
  if (excluidos.manuales.num_documentos > 0) {
    messages.push(
      'Hay gastos capturados a mano. No tienen desglose de tasa y no se pueden declarar con este archivo.'
    );
  }
  if (excluidos.sin_desglose.num_documentos > 0) {
    messages.push(
      'Hay XML cargados antes de guardar el desglose de impuestos, o pagos que no se pudieron clasificar. No entran al archivo. Vuelve a cargarlos si deben declararse.'
    );
  }
  if (excluidos.moneda_extranjera.num_documentos > 0) {
    messages.push(
      'Hay operaciones en moneda extranjera sin tipo de cambio. No se convirtieron a pesos.'
    );
  }
  if (excluidos.notas_sin_base.num_documentos > 0) {
    messages.push(
      'Hay notas de crédito de un proveedor que en este mes no tiene compras contra las cuales restarlas. No se publican en el archivo.'
    );
  }
  return messages;
}

function downloadReport(report: DiotBatchReport): string | null {
  const built = buildDiotBatchFile(report.filas);
  if (!built.ok) {
    return 'Una fila no trae 54 campos. No se generó el archivo.';
  }

  const blob = new Blob([built.text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = diotBatchFileName(report.periodo.mes, report.periodo.año);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return null;
}

export function ExpensesDiotBatchSection(props: ExpensesDiotBatchSectionProps) {
  return (
    <ExpensesDiotBatchPanel
      key={`${props.profileId}-${props.mes}-${props.año}`}
      {...props}
    />
  );
}

function ExpensesDiotBatchPanel({ profileId, mes, año }: ExpensesDiotBatchSectionProps) {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [applied, setApplied] = useState<DiotBatchAjuste[]>([]);
  const [pending, setPending] = useState<DiotBatchAjuste[] | null>(null);
  const [confirmed, setConfirmed] = useState<DiotBatchReport | null>(null);
  const [postError, setPostError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [percentDrafts, setPercentDrafts] = useState<Record<string, string>>({});
  const [detalleRfc, setDetalleRfc] = useState<string | null>(null);
  const requestId = useRef(0);
  const percentTimer = useRef<number | null>(null);
  const committedRef = useRef<DiotBatchAjuste[]>([]);
  const latestRef = useRef<DiotBatchAjuste[]>([]);
  const hasProfile = PROFILE_UUID_REGEX.test(profileId);
  const periodLabel = formatDiotPeriod(mes, año);

  const { data, error, isLoading, isFetching, isError, refetch } = useQuery<DiotBatchReport, Error>({
    queryKey: ['expenses', 'diot-batch', profileId, mes, año],
    queryFn: () => getExpensesDiotBatchClient({ profileId, mes, año }),
    enabled: isOpen && hasProfile,
  });

  const mutation = useMutation({
    mutationFn: (ajustes: DiotBatchAjuste[]) =>
      postExpensesDiotBatchClient({ profileId, mes, año, ajustes }),
  });

  const visible = confirmed ?? data ?? null;
  const displayedAjustes = pending ?? applied;
  const isBusy = mutation.isPending;
  const isUpdating = isBusy || (isFetching && visible != null);
  const canDownload = visible != null && visible.filas.length > 0 && !isBusy && !isFetching;

  function clearPercentTimer(): void {
    if (percentTimer.current == null) return;
    window.clearTimeout(percentTimer.current);
    percentTimer.current = null;
  }

  useEffect(() => {
    return () => {
      if (percentTimer.current == null) return;
      window.clearTimeout(percentTimer.current);
    };
  }, []);

  function baseAjustes(): DiotBatchAjuste[] {
    return latestRef.current;
  }

  function submit(next: DiotBatchAjuste[]): void {
    const id = requestId.current + 1;
    requestId.current = id;
    latestRef.current = next;
    setPending(next);
    setPostError(null);
    setDownloadError(null);
    mutation.mutate(next, {
      onSuccess: (report) => {
        if (id !== requestId.current) return;
        committedRef.current = next;
        latestRef.current = next;
        setConfirmed(report);
        setApplied(next);
        setPending(null);
      },
      onError: (mutationError) => {
        if (id !== requestId.current) return;
        latestRef.current = committedRef.current;
        setPending(null);
        setPostError(errorMessage(mutationError));
      },
    });
  }

  function commitPercent(fila: DiotBatchReport['filas'][number], value: string): void {
    const parsed = parsePercent(value);
    if (parsed == null) {
      setPercentDrafts((current) => {
        const next = { ...current };
        delete next[fila.rfc];
        return next;
      });
      return;
    }

    const base = latestRef.current;
    const currentPercent =
      base.find((ajuste) => ajuste.rfc === fila.rfc)?.iva_no_acreditable_porcentaje ?? 0;
    setPercentDrafts((current) => {
      const next = { ...current };
      delete next[fila.rfc];
      return next;
    });
    if (parsed === currentPercent) return;
    submit(
      upsertDiotAjuste(
        base,
        buildDiotAjusteFromFila(fila, base, { iva_no_acreditable_porcentaje: parsed })
      )
    );
  }

  function handleDownload(): void {
    if (visible == null) return;
    setDownloadError(downloadReport(visible));
  }

  const excluidos = visible ? excluidoMessages(visible.excluidos) : [];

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
          <FileDown className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Archivo DIOT</span>
          <span className="text-muted-foreground block text-xs">
            Carga masiva de 54 campos · {periodLabel}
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
              Selecciona un perfil. El archivo se arma por empresa, con el mes y el año del
              encabezado.
            </p>
          )}

          {hasProfile && isLoading ? (
            <TableRowsSkeleton rows={4} columnWidths={['w-36', 'w-48', 'w-24', 'w-32']} />
          ) : null}

          {hasProfile && isError && visible == null ? (
            <div className="space-y-3">
              <p className="text-destructive text-sm" role="alert">
                {errorMessage(error)}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Reintentar
              </Button>
            </div>
          ) : null}

          {visible ? (
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Importes pagados en {periodLabel}. Las facturas PPD entran por el complemento de
                pago, no por la fecha de emisión. Los números del archivo son los que devuelve el
                servidor, ya redondeados a pesos.
              </p>

              {postError ? (
                <Alert variant="destructive">
                  <TriangleAlert />
                  <AlertTitle>No se aplicó el cambio</AlertTitle>
                  <AlertDescription>{postError}</AlertDescription>
                </Alert>
              ) : null}

              {downloadError ? (
                <p className="text-destructive text-sm" role="alert">
                  {downloadError}
                </p>
              ) : null}

              {excluidos.length > 0 ? (
                <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100">
                  <TriangleAlert />
                  <AlertTitle>Fuera del archivo</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc space-y-1 pl-4">
                      {excluidos.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              ) : null}

              {visible.filas.length > 0 ? (
                <ExpensesDiotBatchRows
                  filas={visible.filas}
                  ajustes={displayedAjustes}
                  percentDrafts={percentDrafts}
                  isBusy={isBusy}
                  detalleRfc={detalleRfc}
                  onToggleDetalle={(rfc) =>
                    setDetalleRfc((current) => (current === rfc ? null : rfc))
                  }
                  onOperacion={(fila, value) => {
                    clearPercentTimer();
                    const base = baseAjustes();
                    submit(
                      upsertDiotAjuste(
                        base,
                        buildDiotAjusteFromFila(fila, base, { tipo_operacion: value })
                      )
                    );
                  }}
                  onRegion={(fila, region) => {
                    clearPercentTimer();
                    const base = baseAjustes();
                    submit(
                      upsertDiotAjuste(
                        base,
                        buildDiotAjusteFromFila(fila, base, {
                          region: region === 'sur' ? 'sur' : null,
                        })
                      )
                    );
                  }}
                  onManifiesto={(fila, value) => {
                    clearPercentTimer();
                    const base = baseAjustes();
                    submit(
                      upsertDiotAjuste(base, buildDiotAjusteFromFila(fila, base, { manifiesto: value }))
                    );
                  }}
                  onPercentChange={(fila, value) => {
                    setPercentDrafts((current) => ({ ...current, [fila.rfc]: value }));
                    clearPercentTimer();
                    percentTimer.current = window.setTimeout(() => {
                      commitPercent(fila, value);
                    }, PERCENT_DEBOUNCE_MS);
                  }}
                  onPercentCommit={(fila, value) => {
                    clearPercentTimer();
                    commitPercent(fila, value);
                  }}
                />
              ) : (
                <EmptyState
                  icon={FileDown}
                  title="Sin operaciones para este periodo"
                  description="Cuando haya pagos con RFC y desglose de impuestos en este mes, aquí podrás armar el archivo."
                  variant="empty"
                  compact
                />
              )}

              <div className="border-border flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-muted-foreground text-xs">
                  {visible.filas.length === 1
                    ? '1 proveedor en el archivo'
                    : `${visible.filas.length.toLocaleString('es-MX')} proveedores en el archivo`}
                </p>
                <Button type="button" disabled={!canDownload} onClick={handleDownload}>
                  <FileDown />
                  Descargar .txt
                </Button>
              </div>
            </div>
          ) : null}

          {isUpdating ? <DashboardUpdatingOverlay /> : null}
        </div>
      ) : null}
    </section>
  );
}
