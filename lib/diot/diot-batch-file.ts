import type {
  DiotBatchAjuste,
  DiotBatchFila,
  DiotFilaAviso,
  DiotManifiesto,
  DiotTipoOperacion,
  DiotTipoTercero,
} from '@/lib/types/diot-batch';

export const DIOT_BATCH_FIELD_COUNT = 54;

export const DIOT_FIELD = {
  baseNorte: 7,
  devolucionNorte: 8,
  baseSur: 9,
  devolucionSur: 10,
  base16: 11,
  ivaNorte: 17,
  ivaSur: 19,
  noRequisitosNorte: 28,
  noRequisitosSur: 32,
  iva16: 21,
  noRequisitos16: 36,
  retenido: 47,
  exento: 49,
  tasaCero: 50,
  noObjeto: 51,
  manifiesto: 53,
} as const;

interface DiotOperacionOption {
  value: DiotTipoOperacion;
  label: string;
}

const OPERACION_NACIONAL: DiotOperacionOption[] = [
  { value: '02', label: 'Enajenación de bienes' },
  { value: '03', label: 'Servicios profesionales' },
  { value: '06', label: 'Uso o goce temporal de bienes' },
  { value: '08', label: 'Importación por transferencia virtual' },
  { value: '85', label: 'Otros' },
];

const OPERACION_EXTRANJERO: DiotOperacionOption[] = [
  { value: '02', label: 'Enajenación de bienes' },
  { value: '03', label: 'Servicios profesionales' },
  { value: '07', label: 'Importación de bienes o servicios' },
];

const OPERACION_GLOBAL: DiotOperacionOption[] = [
  { value: '87', label: 'Operaciones globales' },
];

const FILA_AVISO_TEXT: Record<DiotFilaAviso, string> = {
  PRORRATEO_ESTIMADO:
    'El IVA de uno o más pagos se estimó con las tasas de la factura. Revísalo antes de descargar.',
  NOTA_EXCEDE_BASE:
    'Hay una nota de crédito mayor que las compras del mes. El archivo solo resta hasta el valor de esas compras.',
  TASA_8_SIN_DOMICILIO:
    'La tasa del 8% se colocó en frontera norte. Cámbiala a frontera sur si el proveedor está en la frontera sur.',
  EXTRANJERO_SIN_PAIS:
    'Faltan el identificador fiscal y el país del proveedor extranjero. Esta versión aún no los captura.',
};

const TERCERO_LABEL: Record<DiotTipoTercero, string> = {
  '04': 'Nacional',
  '05': 'Extranjero',
  '15': 'Global',
};

export function getDiotOperacionOptions(tipoTercero: DiotTipoTercero): DiotOperacionOption[] {
  if (tipoTercero === '05') return OPERACION_EXTRANJERO;
  if (tipoTercero === '15') return OPERACION_GLOBAL;
  return OPERACION_NACIONAL;
}

export function getDiotTerceroLabel(tipoTercero: DiotTipoTercero): string {
  return TERCERO_LABEL[tipoTercero];
}

export function getDiotAvisoText(code: string): string {
  if (code in FILA_AVISO_TEXT) {
    return FILA_AVISO_TEXT[code as DiotFilaAviso];
  }
  return code;
}

export function diotBatchFileName(mes: number, año: number): string {
  return `DIOT_${String(mes).padStart(2, '0')}_${año}.txt`;
}

export function buildDiotBatchLine(campos: Array<string | null>): string | null {
  if (campos.length !== DIOT_BATCH_FIELD_COUNT) return null;
  return campos.map((value) => value ?? '').join('|');
}

export function buildDiotBatchFile(filas: DiotBatchFila[]): { ok: true; text: string } | { ok: false } {
  const lines: string[] = [];
  for (const fila of filas) {
    const line = buildDiotBatchLine(fila.campos);
    if (line == null) return { ok: false };
    lines.push(line);
  }
  return { ok: true, text: lines.join('\n') };
}

export function filaHasTasa8(fila: DiotBatchFila): boolean {
  if (fila.avisos.includes('TASA_8_SIN_DOMICILIO')) return true;
  const campos = fila.campos;
  return (
    campos[DIOT_FIELD.baseNorte] != null ||
    campos[DIOT_FIELD.devolucionNorte] != null ||
    campos[DIOT_FIELD.baseSur] != null ||
    campos[DIOT_FIELD.devolucionSur] != null
  );
}

export function readCampo(fila: DiotBatchFila, index: number): string | null {
  return fila.campos[index] ?? null;
}

export function findDiotAjuste(
  ajustes: DiotBatchAjuste[],
  rfc: string
): DiotBatchAjuste | undefined {
  return ajustes.find((ajuste) => ajuste.rfc === rfc);
}

export function upsertDiotAjuste(
  ajustes: DiotBatchAjuste[],
  next: DiotBatchAjuste
): DiotBatchAjuste[] {
  const index = ajustes.findIndex((ajuste) => ajuste.rfc === next.rfc);
  if (index === -1) return [...ajustes, next];
  return ajustes.map((ajuste, itemIndex) => (itemIndex === index ? next : ajuste));
}

interface DiotAjustePatch {
  tipo_operacion?: DiotTipoOperacion;
  region?: DiotBatchAjuste['region'];
  iva_no_acreditable_porcentaje?: number;
  manifiesto?: DiotManifiesto;
}

export function buildDiotAjuste(
  fila: DiotBatchFila,
  current: DiotBatchAjuste | undefined,
  patch: DiotAjustePatch
): DiotBatchAjuste {
  const manifiestoCampo = fila.campos[DIOT_FIELD.manifiesto];
  const manifiestoActual: DiotManifiesto = manifiestoCampo === '02' ? '02' : '01';

  return {
    rfc: fila.rfc,
    tipo_tercero: fila.tipo_tercero,
    tipo_operacion: patch.tipo_operacion ?? current?.tipo_operacion ?? fila.tipo_operacion,
    region: patch.region !== undefined ? patch.region : (current?.region ?? null),
    iva_no_acreditable_porcentaje:
      patch.iva_no_acreditable_porcentaje ?? current?.iva_no_acreditable_porcentaje ?? 0,
    manifiesto: patch.manifiesto ?? current?.manifiesto ?? manifiestoActual,
  };
}

export function readDiotBatchErrorMessage(data: unknown): string {
  if (typeof data !== 'object' || data === null) {
    return 'No se pudo calcular el archivo DIOT.';
  }

  const record = data as {
    error?: unknown;
    message?: unknown;
    errors?: unknown;
  };

  if (Array.isArray(record.errors)) {
    const firstWithMessage = record.errors.find((item) => {
      if (typeof item !== 'object' || item === null) return false;
      return typeof (item as { message?: unknown }).message === 'string';
    });
    if (typeof firstWithMessage === 'object' && firstWithMessage !== null) {
      const message = (firstWithMessage as { message?: unknown }).message;
      if (typeof message === 'string' && message.length > 0) return message;
    }
  }

  if (typeof record.error === 'string' && record.error.length > 0) return record.error;
  if (typeof record.message === 'string' && record.message.length > 0) return record.message;
  return 'No se pudo calcular el archivo DIOT.';
}
