// Documentos para os motoristas (PDF): cadastrados pelo admin, vistos no app
// do motorista. Os PDFs são entregues por /motorista/documentos/arquivo/<id>,
// que o service worker (public/sw.js) guarda no celular para abrir sem internet.

export const DRIVER_DOCS_BUCKET = "driver-docs";
/** Avisa o admin com esta antecedência (dias) antes de vencer. */
export const EXPIRY_WARN_DAYS = 30;
/** Mesmo nome usado no public/sw.js. */
export const DOCS_CACHE = "cotaflow-docs-v1";

export interface DriverDocument {
  id: string;
  title: string;
  description: string | null;
  file_path: string;
  file_name: string | null;
  file_size: number | null;
  valid_until: string | null;
  active: boolean;
  position: number;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export const DRIVER_DOC_COLUMNS =
  "id, title, description, file_path, file_name, file_size, valid_until, active, position, created_by_name, created_at, updated_at";

/** Endereço do PDF no app; ?v= muda quando o arquivo é trocado (o celular baixa de novo). */
export function docFileUrl(d: Pick<DriverDocument, "id" | "updated_at">) {
  return `/motorista/documentos/arquivo/${d.id}?v=${new Date(d.updated_at).getTime()}`;
}

function today() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

/** Dias até vencer (0 = vence hoje, negativo = vencido); null = sem validade. */
export function daysToExpire(validUntil: string | null): number | null {
  if (!validUntil) return null;
  const [y, m, d] = validUntil.slice(0, 10).split("-").map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - today().getTime()) / 864e5);
}

export type ValidityState = "sem" | "ok" | "vencendo" | "vencido";

export function validityState(validUntil: string | null): ValidityState {
  const n = daysToExpire(validUntil);
  if (n === null) return "sem";
  if (n < 0) return "vencido";
  return n <= EXPIRY_WARN_DAYS ? "vencendo" : "ok";
}

export function fmtDate(iso: string | null) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function validityLabel(validUntil: string | null): string {
  const n = daysToExpire(validUntil);
  if (n === null) return "Sem validade";
  if (n < 0) return `Vencido em ${fmtDate(validUntil)}`;
  if (n === 0) return "Vence hoje";
  if (n <= EXPIRY_WARN_DAYS) return `Vence em ${n} dia${n === 1 ? "" : "s"} (${fmtDate(validUntil)})`;
  return `Válido até ${fmtDate(validUntil)}`;
}

export function fmtSize(bytes: number | null) {
  if (!bytes) return "";
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
