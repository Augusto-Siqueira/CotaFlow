"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { DataTable, type Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { buttonClasses } from "@/components/Button";
import { useFeedback } from "@/components/Feedback";
import {
  DRIVER_DOCS_BUCKET,
  DRIVER_DOC_COLUMNS,
  EXPIRY_WARN_DAYS,
  docFileUrl,
  fmtSize,
  validityLabel,
  validityState,
  type DriverDocument,
} from "@/lib/driverDocs";

// Administração · Documentos dos motoristas: PDFs que todos os motoristas veem
// no app (e abrem sem internet). Só o admin cadastra. Documento vencido some
// do app do motorista; perto de vencer, aparece o aviso aqui.

const MAX_MB = 20;
const inputCls =
  "w-full rounded-lg border border-navy-300 px-3 py-2 text-sm text-navy-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500";
const labelCls = "mb-1 block text-sm font-medium text-navy-700";

interface FormState {
  title: string;
  description: string;
  valid_until: string;
  active: boolean;
  file: File | null;
}
const EMPTY: FormState = { title: "", description: "", valid_until: "", active: true, file: null };

export default function DocumentosMotoristasPage() {
  const { isAdmin, loading: authLoading, user } = useAuth();
  const { toastError, toastSuccess, confirm: askConfirm } = useFeedback();
  const [docs, setDocs] = useState<DriverDocument[] | null>(null);
  const [editing, setEditing] = useState<DriverDocument | "new" | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("driver_documents").select(DRIVER_DOC_COLUMNS).order("position").order("title");
    if (error) toastError(`Não foi possível carregar (${error.message}).`);
    setDocs((data as DriverDocument[] | null) ?? []);
  }, [toastError]);

  useEffect(() => {
    if (!isAdmin) return;
    queueMicrotask(() => {
      load();
    });
  }, [isAdmin, load]);

  const alerts = useMemo(() => {
    const act = (docs ?? []).filter((d) => d.active);
    return {
      vencidos: act.filter((d) => validityState(d.valid_until) === "vencido"),
      vencendo: act.filter((d) => validityState(d.valid_until) === "vencendo"),
    };
  }, [docs]);

  function openNew() {
    setForm(EMPTY);
    setEditing("new");
  }
  function openEdit(d: DriverDocument) {
    setForm({ title: d.title, description: d.description ?? "", valid_until: d.valid_until ?? "", active: d.active, file: null });
    setEditing(d);
  }

  async function save() {
    const title = form.title.trim();
    if (title.length < 2) return toastError("Informe o nome do documento.");
    if (editing === "new" && !form.file) return toastError("Escolha o arquivo PDF.");
    if (form.file && !/\.pdf$/i.test(form.file.name) && form.file.type !== "application/pdf") return toastError("O arquivo precisa ser PDF.");
    if (form.file && form.file.size > MAX_MB * 1024 * 1024) return toastError(`O PDF passa de ${MAX_MB} MB. Reduza o arquivo e tente de novo.`);
    setSaving(true);
    let uploaded: string | null = null;
    try {
      if (form.file) {
        uploaded = `${crypto.randomUUID()}.pdf`;
        const { error } = await supabase.storage.from(DRIVER_DOCS_BUCKET).upload(uploaded, form.file, { contentType: "application/pdf" });
        if (error) throw new Error(error.message);
      }
      const now = new Date().toISOString();
      const base = {
        title,
        description: form.description.trim() || null,
        valid_until: form.valid_until || null,
        active: form.active,
        updated_at: now,
        ...(uploaded && form.file ? { file_path: uploaded, file_name: form.file.name, file_size: form.file.size } : {}),
      };
      if (editing === "new") {
        const name = ((user?.user_metadata?.name as string | undefined) ?? user?.email ?? null) || null;
        const { error } = await supabase.from("driver_documents").insert({ ...base, created_by_name: name, position: docs?.length ?? 0 });
        if (error) throw new Error(error.message);
        toastSuccess("Documento cadastrado. Os motoristas já veem no app.");
      } else if (editing) {
        const { error } = await supabase.from("driver_documents").update(base).eq("id", editing.id);
        if (error) throw new Error(error.message);
        // Arquivo trocado: o antigo sai do armazenamento.
        if (uploaded) await supabase.storage.from(DRIVER_DOCS_BUCKET).remove([editing.file_path]);
        toastSuccess("Documento atualizado.");
      }
      uploaded = null;
      setEditing(null);
      await load();
    } catch (e) {
      toastError(`Não foi possível salvar (${(e as Error).message}).`);
    } finally {
      // Falhou depois do envio do arquivo: não deixa o PDF solto no armazenamento.
      if (uploaded) await supabase.storage.from(DRIVER_DOCS_BUCKET).remove([uploaded]);
      setSaving(false);
    }
  }

  async function remove(d: DriverDocument) {
    if (!(await askConfirm(`Excluir o documento "${d.title}"? Ele some do app dos motoristas.`, { confirmLabel: "Excluir" }))) return;
    const { error } = await supabase.from("driver_documents").delete().eq("id", d.id);
    if (error) return toastError(`Não foi possível excluir (${error.message}).`);
    await supabase.storage.from(DRIVER_DOCS_BUCKET).remove([d.file_path]);
    toastSuccess("Documento excluído.");
    await load();
  }

  const columns: Column<DriverDocument>[] = [
    {
      key: "doc",
      header: "Documento",
      mobile: "title",
      cell: (d) => (
        <span className="block max-w-md">
          <span className="block font-medium text-navy-900">{d.title}</span>
          {d.description && <span className="block text-xs text-navy-500">{d.description}</span>}
        </span>
      ),
    },
    {
      key: "arq",
      header: "Arquivo",
      mobile: "field",
      cell: (d) => (
        <span className="text-xs text-navy-600">
          {d.file_name ?? "PDF"}
          {d.file_size ? ` · ${fmtSize(d.file_size)}` : ""}
        </span>
      ),
    },
    {
      key: "val",
      header: "Validade",
      mobile: "field",
      cell: (d) => {
        const st = validityState(d.valid_until);
        const cls =
          st === "vencido"
            ? "bg-red-100 text-red-800"
            : st === "vencendo"
              ? "bg-amber-100 text-amber-900"
              : "text-navy-600";
        return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${cls}`}>{validityLabel(d.valid_until)}</span>;
      },
    },
    {
      key: "app",
      header: "No app",
      mobile: "badge",
      cell: (d) =>
        !d.active ? (
          <span className="text-xs text-navy-500">oculto</span>
        ) : validityState(d.valid_until) === "vencido" ? (
          <span className="text-xs font-medium text-red-700">não aparece (vencido)</span>
        ) : (
          <span className="text-xs font-medium text-brand-700">aparece</span>
        ),
    },
    {
      key: "acoes",
      header: "",
      mobile: "actions",
      cell: (d) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          <a href={docFileUrl(d)} target="_blank" rel="noopener" className={buttonClasses("secondary", "sm")}>
            Abrir
          </a>
          <button type="button" className={buttonClasses("secondary", "sm")} onClick={() => openEdit(d)}>
            Editar
          </button>
          <button type="button" className={buttonClasses("danger", "sm")} onClick={() => remove(d)}>
            Excluir
          </button>
        </span>
      ),
    },
  ];

  if (authLoading) return null;
  if (!isAdmin) {
    return (
      <div className="mx-auto w-full max-w-md px-6 py-16 text-center">
        <h1 className="text-lg font-semibold text-navy-900">Acesso restrito</h1>
        <p className="mt-2 text-sm text-navy-500">Só o admin cadastra os documentos dos motoristas.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-navy-900">Documentos dos motoristas</h1>
          <p className="text-sm text-navy-500">
            PDFs que todos os motoristas veem no app, em Documentos. O app guarda os arquivos no celular para abrir sem internet.
          </p>
        </div>
        <button type="button" className={buttonClasses("primary", "md")} onClick={openNew}>
          Novo documento
        </button>
      </div>

      {(alerts.vencidos.length > 0 || alerts.vencendo.length > 0) && (
        <div className="mt-5 space-y-2">
          {alerts.vencidos.length > 0 && (
            <p role="alert" className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-800">
              <b>{alerts.vencidos.length} vencido{alerts.vencidos.length > 1 ? "s" : ""}</b> e fora do app dos motoristas:{" "}
              {alerts.vencidos.map((d) => d.title).join(", ")}. Troque o arquivo e a validade em Editar.
            </p>
          )}
          {alerts.vencendo.length > 0 && (
            <p className="rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
              <b>{alerts.vencendo.length} vence{alerts.vencendo.length > 1 ? "m" : ""}</b> nos próximos {EXPIRY_WARN_DAYS} dias:{" "}
              {alerts.vencendo.map((d) => `${d.title} (${validityLabel(d.valid_until).replace(/^Vence /, "")})`).join(", ")}.
            </p>
          )}
        </div>
      )}

      <section className="mt-6 rounded-xl border border-navy-200 bg-white p-4 shadow-sm">
        {docs === null ? (
          <p className="py-10 text-center text-sm text-navy-500">Carregando...</p>
        ) : docs.length === 0 ? (
          <p className="py-10 text-center text-sm text-navy-500">Nenhum documento ainda. Toque em &quot;Novo documento&quot; para cadastrar o primeiro PDF.</p>
        ) : (
          <DataTable rows={docs} columns={columns} rowKey={(d) => d.id} />
        )}
      </section>

      {editing && (
        <Modal onClose={() => !saving && setEditing(null)} labelledBy="doc-form-title" className="max-w-lg">
          <div className="flex flex-col gap-4">
            <h2 id="doc-form-title" className="text-lg font-semibold text-navy-900">
              {editing === "new" ? "Novo documento" : "Editar documento"}
            </h2>
            <div>
              <label className={labelCls} htmlFor="doc-title">
                Nome do documento
              </label>
              <input
                id="doc-title"
                className={inputCls}
                value={form.title}
                maxLength={120}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex.: Ficha de emergência — Metanol"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="doc-desc">
                Descrição <span className="font-normal text-navy-500">(opcional)</span>
              </label>
              <input
                id="doc-desc"
                className={inputCls}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Ex.: levar impressa na cabine"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="doc-valid">
                Validade <span className="font-normal text-navy-500">(opcional)</span>
              </label>
              <input
                id="doc-valid"
                type="date"
                className={inputCls}
                value={form.valid_until}
                onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))}
              />
              <p className="mt-1 text-xs text-navy-500">
                Vencido, sai do app dos motoristas. Avisamos aqui {EXPIRY_WARN_DAYS} dias antes.
              </p>
            </div>
            <div>
              <label className={labelCls} htmlFor="doc-file">
                Arquivo PDF{" "}
                {editing !== "new" && <span className="font-normal text-navy-500">(escolha só se for trocar: {editing.file_name ?? "PDF atual"})</span>}
              </label>
              <input
                id="doc-file"
                type="file"
                accept="application/pdf,.pdf"
                className="block w-full cursor-pointer text-sm text-navy-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-navy-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-navy-800"
                onChange={(e) => setForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))}
              />
              <p className="mt-1 text-xs text-navy-500">Até {MAX_MB} MB.</p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-navy-800">
              <input type="checkbox" className="cursor-pointer" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
              Aparece no app dos motoristas
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className={buttonClasses("secondary", "md")} disabled={saving} onClick={() => setEditing(null)}>
                Cancelar
              </button>
              <button type="button" className={buttonClasses("primary", "md")} disabled={saving} onClick={save}>
                {saving ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
