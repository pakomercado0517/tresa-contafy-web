export type DiotTipoTercero = '04' | '05' | '15';

export type DiotTipoOperacion = '02' | '03' | '06' | '07' | '08' | '85' | '87';

export type DiotRegion = 'norte' | 'sur' | 'nacional';

export type DiotManifiesto = '01' | '02';

export type DiotDocumentoOrigen = 'PUE' | 'COMPLEMENTO_PAGO' | 'EGRESO';

export type DiotFilaAviso =
  | 'PRORRATEO_ESTIMADO'
  | 'NOTA_EXCEDE_BASE'
  | 'TASA_8_SIN_DOMICILIO'
  | 'EXTRANJERO_SIN_PAIS';

export interface DiotBatchDocumento {
  uuid: string;
  origen: DiotDocumentoOrigen;
  tipo_comprobante: string;
  fecha_pago: string;
  moneda: string;
  base: string;
  iva: string;
  tasa: string | null;
  estimado: boolean;
}

export interface DiotBatchFila {
  rfc: string;
  nombre: string | null;
  tipo_tercero: DiotTipoTercero;
  tipo_operacion: DiotTipoOperacion;
  num_documentos: number;
  campos: Array<string | null>;
  avisos: string[];
  documentos: DiotBatchDocumento[];
}

export interface DiotBatchExcluidoConteo {
  num_documentos: number;
}

export interface DiotBatchExcluidoSinRfc extends DiotBatchExcluidoConteo {
  total_sin_iva: string;
}

export interface DiotBatchExcluidos {
  sin_rfc: DiotBatchExcluidoSinRfc;
  ppd_sin_complemento: DiotBatchExcluidoConteo;
  manuales: DiotBatchExcluidoConteo;
  sin_desglose: DiotBatchExcluidoConteo;
  moneda_extranjera: DiotBatchExcluidoConteo;
  notas_sin_base: DiotBatchExcluidoConteo;
}

export interface DiotBatchPeriodo {
  mes: number;
  año: number;
}

export interface DiotBatchReport {
  periodo: DiotBatchPeriodo;
  filas: DiotBatchFila[];
  excluidos: DiotBatchExcluidos;
}

export interface DiotBatchAjuste {
  rfc: string;
  tipo_tercero: DiotTipoTercero;
  tipo_operacion: DiotTipoOperacion;
  region: DiotRegion | null;
  iva_no_acreditable_porcentaje: number;
  manifiesto: DiotManifiesto;
}

export interface PostDiotBatchRequest {
  profileId: string;
  mes: number;
  año: number;
  ajustes: DiotBatchAjuste[];
}
