'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import {
  DIOT_FIELD,
  buildDiotAjuste,
  filaHasTasa8,
  findDiotAjuste,
  getDiotAvisoText,
  getDiotOperacionOptions,
  getDiotTerceroLabel,
  readCampo,
} from '@/lib/diot/diot-batch-file';
import type {
  DiotBatchAjuste,
  DiotBatchDocumento,
  DiotBatchFila,
  DiotDocumentoOrigen,
  DiotManifiesto,
  DiotTipoOperacion,
} from '@/lib/types/diot-batch';
import { formatCurrency, formatCurrencyCompact } from '@/lib/utils/format';

const ORIGEN_LABEL: Record<DiotDocumentoOrigen, string> = {
  PUE: 'Pago en una exhibición',
  COMPLEMENTO_PAGO: 'Complemento de pago',
  EGRESO: 'Nota de crédito',
};

interface DiotBatchControls {
  ajustes: DiotBatchAjuste[];
  percentDrafts: Record<string, string>;
  isBusy: boolean;
  detalleRfc: string | null;
  onToggleDetalle: (rfc: string) => void;
  onOperacion: (fila: DiotBatchFila, value: DiotTipoOperacion) => void;
  onRegion: (fila: DiotBatchFila, region: 'norte' | 'sur') => void;
  onManifiesto: (fila: DiotBatchFila, value: DiotManifiesto) => void;
  onPercentChange: (fila: DiotBatchFila, value: string) => void;
  onPercentCommit: (fila: DiotBatchFila, value: string) => void;
}

interface ExpensesDiotBatchRowsProps extends DiotBatchControls {
  filas: DiotBatchFila[];
}

function formatCampo(value: string | null): string {
  if (value == null || value === '') return '—';
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  return formatCurrencyCompact(amount);
}

function formatPagoDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatTasa(tasa: string | null): string {
  if (tasa == null) return 'Exento o no objeto';
  if (tasa.startsWith('0.160')) return '16%';
  if (tasa.startsWith('0.080')) return '8%';
  if (tasa.startsWith('0.000')) return '0%';
  return tasa;
}

function Iva16Value({ fila }: { fila: DiotBatchFila }) {
  const acreditable = readCampo(fila, DIOT_FIELD.iva16);
  const noRequisitos = readCampo(fila, DIOT_FIELD.noRequisitos16);

  if (acreditable == null && noRequisitos != null) {
    return (
      <span>
        <span className="block">{formatCampo(noRequisitos)}</span>
        <span className="text-muted-foreground block text-xs">No cumple requisitos</span>
      </span>
    );
  }

  return (
    <span>
      <span className="block">{formatCampo(acreditable)}</span>
      {noRequisitos != null ? (
        <span className="text-muted-foreground block text-xs">
          No cumple requisitos {formatCampo(noRequisitos)}
        </span>
      ) : null}
    </span>
  );
}

function Tasa8Value({ fila }: { fila: DiotBatchFila }) {
  const norte = readCampo(fila, DIOT_FIELD.baseNorte);
  const sur = readCampo(fila, DIOT_FIELD.baseSur);
  if (norte == null && sur == null) return <span>—</span>;

  return (
    <span>
      {norte != null ? <span className="block">Norte {formatCampo(norte)}</span> : null}
      {sur != null ? <span className="block">Sur {formatCampo(sur)}</span> : null}
    </span>
  );
}

function AvisoList({ fila }: { fila: DiotBatchFila }) {
  if (fila.avisos.length === 0) return <span className="text-muted-foreground">Sin avisos</span>;

  return (
    <ul className="space-y-1">
      {fila.avisos.map((aviso) => (
        <li key={aviso} className="text-xs leading-snug">
          {getDiotAvisoText(aviso)}
        </li>
      ))}
    </ul>
  );
}

function DiotBatchControlsFields({
  fila,
  idPrefix,
  ajustes,
  percentDrafts,
  isBusy,
  onOperacion,
  onRegion,
  onManifiesto,
  onPercentChange,
  onPercentCommit,
}: Omit<DiotBatchControls, 'detalleRfc' | 'onToggleDetalle'> & {
  fila: DiotBatchFila;
  idPrefix: string;
}) {
  const ajuste = findDiotAjuste(ajustes, fila.rfc);
  const operacion = ajuste?.tipo_operacion ?? fila.tipo_operacion;
  const region = ajuste?.region === 'sur' ? 'sur' : 'norte';
  const manifiesto = ajuste?.manifiesto ?? (readCampo(fila, DIOT_FIELD.manifiesto) === '02' ? '02' : '01');
  const percentValue =
    percentDrafts[fila.rfc] ?? String(ajuste?.iva_no_acreditable_porcentaje ?? 0);
  const opciones = getDiotOperacionOptions(fila.tipo_tercero);
  const muestraRegion = filaHasTasa8(fila);
  const operacionId = `${idPrefix}-operacion-${fila.rfc}`;
  const regionId = `${idPrefix}-region-${fila.rfc}`;
  const percentId = `${idPrefix}-porcentaje-${fila.rfc}`;
  const manifiestoId = `${idPrefix}-manifiesto-${fila.rfc}`;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor={operacionId}>Tipo de operación</Label>
        <Select
          value={operacion}
          disabled={isBusy || opciones.length === 1}
          onValueChange={(value) => onOperacion(fila, value as DiotTipoOperacion)}
        >
          <SelectTrigger id={operacionId} className="w-full min-w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {opciones.map((opcion) => (
              <SelectItem key={opcion.value} value={opcion.value}>
                {opcion.value} · {opcion.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {muestraRegion ? (
        <div className="space-y-1">
          <Label htmlFor={regionId}>Región de la tasa 8%</Label>
          <Select
            value={region}
            disabled={isBusy}
            onValueChange={(value) => onRegion(fila, value === 'sur' ? 'sur' : 'norte')}
          >
            <SelectTrigger id={regionId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="norte">Frontera norte</SelectItem>
              <SelectItem value="sur">Frontera sur</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="space-y-1">
        <Label htmlFor={percentId}>IVA que no cumple requisitos (%)</Label>
        <Input
          id={percentId}
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          step={1}
          disabled={isBusy}
          value={percentValue}
          onChange={(event) => onPercentChange(fila, event.target.value)}
          onBlur={(event) => onPercentCommit(fila, event.target.value)}
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor={manifiestoId}>Efectos fiscales</Label>
        <Select
          value={manifiesto}
          disabled={isBusy}
          onValueChange={(value) => onManifiesto(fila, value === '02' ? '02' : '01')}
        >
          <SelectTrigger id={manifiestoId} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="01">01 · Sí</SelectItem>
            <SelectItem value="02">02 · No</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function DocumentoList({ documentos }: { documentos: DiotBatchDocumento[] }) {
  if (documentos.length === 0) {
    return <p className="text-muted-foreground text-sm">Esta fila no trae comprobantes de soporte.</p>;
  }

  return (
    <ul className="space-y-2">
      {documentos.map((documento, index) => (
        <li key={`${documento.uuid}-${documento.origen}-${index}`} className="text-sm">
          <p className="font-medium">{ORIGEN_LABEL[documento.origen]}</p>
          <p className="text-muted-foreground font-mono text-xs">{documento.uuid}</p>
          <p className="text-muted-foreground text-xs">
            {formatPagoDate(documento.fecha_pago)} · {formatTasa(documento.tasa)} · Base{' '}
            {formatCurrency(Number(documento.base))} · IVA {formatCurrency(Number(documento.iva))}
            {documento.estimado ? ' · Monto estimado' : ''}
          </p>
        </li>
      ))}
    </ul>
  );
}

function ImportesExtra({ fila }: { fila: DiotBatchFila }) {
  const extras = [
    { label: 'IVA retenido', value: readCampo(fila, DIOT_FIELD.retenido) },
    { label: 'Exento', value: readCampo(fila, DIOT_FIELD.exento) },
    { label: 'Tasa 0%', value: readCampo(fila, DIOT_FIELD.tasaCero) },
    { label: 'No objeto', value: readCampo(fila, DIOT_FIELD.noObjeto) },
  ].filter((item) => item.value != null);

  if (extras.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {extras.map((item) => (
        <li key={item.label}>
          <span className="text-muted-foreground">{item.label}: </span>
          <span className="tabular-nums">{formatCampo(item.value)}</span>
        </li>
      ))}
    </ul>
  );
}

function DiotBatchDetalle({ fila }: { fila: DiotBatchFila }) {
  return (
    <div className="bg-muted/30 space-y-3 rounded-md p-3">
      <ImportesExtra fila={fila} />
      <DocumentoList documentos={fila.documentos} />
    </div>
  );
}

export function ExpensesDiotBatchRows({
  filas,
  detalleRfc,
  onToggleDetalle,
  ...controls
}: ExpensesDiotBatchRowsProps) {
  return (
    <>
      <DashboardListMobile>
        {filas.map((fila) => (
          <DashboardListItemCard
            key={fila.rfc}
            title={fila.nombre ?? 'Sin nombre'}
            subtitle={<span className="font-mono">{fila.rfc}</span>}
            meta={getDiotTerceroLabel(fila.tipo_tercero)}
            amount={formatCampo(readCampo(fila, DIOT_FIELD.base16))}
            fields={[
              { label: 'IVA 16%', value: <Iva16Value fila={fila} /> },
              { label: 'Tasa 8%', value: <Tasa8Value fila={fila} /> },
              { label: 'Avisos', value: <AvisoList fila={fila} /> },
            ]}
            actions={
              <div className="space-y-3">
                <DiotBatchControlsFields fila={fila} idPrefix="diot-m" {...controls} />
                <button
                  type="button"
                  className="text-primary text-sm underline-offset-4 hover:underline"
                  aria-expanded={detalleRfc === fila.rfc}
                  onClick={() => onToggleDetalle(fila.rfc)}
                >
                  {detalleRfc === fila.rfc ? 'Ocultar comprobantes' : 'Ver comprobantes'}
                </button>
                {detalleRfc === fila.rfc ? <DiotBatchDetalle fila={fila} /> : null}
              </div>
            }
          />
        ))}
      </DashboardListMobile>

      <DashboardListDesktop>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-40">Proveedor</TableHead>
              <TableHead className="min-w-32">RFC</TableHead>
              <TableHead>Tercero</TableHead>
              <TableHead className="min-w-52">Operación y ajustes</TableHead>
              <TableHead className="text-right">Base 16%</TableHead>
              <TableHead className="text-right">IVA 16%</TableHead>
              <TableHead className="text-right">Tasa 8%</TableHead>
              <TableHead className="min-w-56">Avisos</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila) => (
              <FilaDesktop
                key={fila.rfc}
                fila={fila}
                isOpen={detalleRfc === fila.rfc}
                onToggleDetalle={onToggleDetalle}
                {...controls}
              />
            ))}
          </TableBody>
        </Table>
      </DashboardListDesktop>
    </>
  );
}

function FilaDesktop({
  fila,
  isOpen,
  onToggleDetalle,
  ...controls
}: Omit<DiotBatchControls, 'detalleRfc'> & { fila: DiotBatchFila; isOpen: boolean }) {
  return (
    <>
      <TableRow>
        <TableCell>
          <p className="max-w-56 truncate" title={fila.nombre ?? 'Sin nombre'}>
            {fila.nombre ?? 'Sin nombre'}
          </p>
          <button
            type="button"
            className="text-primary mt-1 text-xs underline-offset-4 hover:underline"
            aria-expanded={isOpen}
            onClick={() => onToggleDetalle(fila.rfc)}
          >
            {isOpen ? 'Ocultar comprobantes' : `${fila.num_documentos} comprobantes`}
          </button>
        </TableCell>
        <TableCell className="font-mono text-xs">{fila.rfc}</TableCell>
        <TableCell>{getDiotTerceroLabel(fila.tipo_tercero)}</TableCell>
        <TableCell>
          <DiotBatchControlsFields fila={fila} idPrefix="diot-d" {...controls} />
        </TableCell>
        <TableCell className="text-right tabular-nums">
          {formatCampo(readCampo(fila, DIOT_FIELD.base16))}
        </TableCell>
        <TableCell className="text-right tabular-nums">
          <Iva16Value fila={fila} />
        </TableCell>
        <TableCell className="text-right tabular-nums">
          <Tasa8Value fila={fila} />
        </TableCell>
        <TableCell>
          <AvisoList fila={fila} />
        </TableCell>
      </TableRow>
      {isOpen ? (
        <TableRow>
          <TableCell colSpan={8}>
            <DiotBatchDetalle fila={fila} />
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}

export function buildDiotAjusteFromFila(
  fila: DiotBatchFila,
  ajustes: DiotBatchAjuste[],
  patch: Parameters<typeof buildDiotAjuste>[2]
): DiotBatchAjuste {
  return buildDiotAjuste(fila, findDiotAjuste(ajustes, fila.rfc), patch);
}
