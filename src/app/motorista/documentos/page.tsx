"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { agoLabel, cached, must } from "@/lib/offline/refdata";
import { useOffline } from "@/lib/offline/OfflineProvider";
import { loadPdfjs, pdfWorkerUrl } from "@/lib/pdfjs";
import { DOCS_CACHE, DRIVER_DOC_COLUMNS, docFileUrl, fmtSize, validityLabel, validityState, type DriverDocument } from "@/lib/driverDocs";

// Documentos para os motoristas (PDF). Com sinal, o app baixa todos para o
// celular (o service worker guarda), e eles abrem depois mesmo sem internet.

export default function DocumentosMotoristaPage() {
  const { user, isDriver, loading: authLoading } = useAuth();
  const { offline } = useOffline();
  const [docs, setDocs] = useState<DriverDocument[] | null>(null);
  const [stale, setStale] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || !isDriver) return;
    let cancel = false;
    cached<DriverDocument[]>(`${user.id}:docs`, async () =>
      must(await supabase.from("driver_documents").select(DRIVER_DOC_COLUMNS).order("position").order("title"))
    )
      .then((r) => {
        if (cancel) return;
        setDocs(r.data);
        setStale(r.stale ? r.at : null);
      })
      .catch((e) => {
        if (!cancel) setError(e instanceof Error ? e.message : "erro");
      });
    return () => {
      cancel = true;
    };
  }, [user, isDriver]);

  // Guarda os PDFs no celular (com sinal) e marca os que já estão guardados.
  useEffect(() => {
    if (!docs?.length || typeof caches === "undefined") return;
    let cancel = false;
    (async () => {
      const cache = await caches.open(DOCS_CACHE);
      const has = async (d: DriverDocument) => Boolean(await cache.match(new URL(docFileUrl(d), location.origin).toString()));
      const mark = async () => {
        const m: Record<string, boolean> = {};
        for (const d of docs) m[d.id] = await has(d);
        if (!cancel) setSaved(m);
      };
      await mark();
      if (offline || !navigator.serviceWorker?.controller) return;
      setSaving(true);
      // Deixa a tela de leitura e o pdf.js guardados no celular, para abrir sem internet.
      await Promise.all([
        fetch("/motorista/documentos/ver").catch(() => null),
        loadPdfjs().catch(() => null),
        fetch(pdfWorkerUrl()).catch(() => null),
      ]);
      for (const d of docs) {
        if (cancel) break;
        if (!(await has(d))) await fetch(docFileUrl(d)).catch(() => null);
      }
      if (!cancel) setSaving(false);
      await mark();
    })();
    return () => {
      cancel = true;
    };
  }, [docs, offline]);

  if (authLoading) return null;
  if (!isDriver) {
    return (
      <div className="mx-auto w-full max-w-md px-6 py-16 text-center">
        <h1 className="text-lg font-semibold text-navy-900">Documentos</h1>
        <p className="mt-2 text-sm text-navy-500">Esta tela é do aplicativo do motorista.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <ButtonLink href="/motorista" variant="secondary" size="sm">
        Voltar
      </ButtonLink>
      <h1 className="mt-4 text-xl font-semibold text-navy-900">Documentos</h1>
      <p className="text-sm text-navy-500">Toque para abrir. Os documentos ficam guardados no celular e abrem mesmo sem internet.</p>
      {stale && <p className="mt-2 text-xs text-amber-700">Dados guardados no celular ({agoLabel(stale)}).</p>}
      {error && (
        <div role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Não foi possível carregar os documentos ({error}).
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {docs === null && !error ? (
          <li className="text-sm text-navy-500">Carregando...</li>
        ) : docs?.length === 0 ? (
          <li className="rounded-xl border border-navy-200 bg-white px-4 py-6 text-center text-sm text-navy-500">Nenhum documento disponível.</li>
        ) : (
          docs?.map((d) => {
            const st = validityState(d.valid_until);
            return (
              <li key={d.id}>
                <Link
                  href={`/motorista/documentos/ver?id=${d.id}`}
                  className="flex items-start gap-3 rounded-xl border border-navy-200 bg-white p-4 shadow-sm transition-colors hover:border-brand-500"
                >
                  <span className="mt-0.5 text-2xl" aria-hidden="true">
                    📄
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-navy-900">{d.title}</span>
                    {d.description && <span className="mt-0.5 block text-xs text-navy-600">{d.description}</span>}
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      {st !== "sem" && (
                        <span className={st === "vencendo" ? "rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-900" : "text-navy-500"}>
                          {validityLabel(d.valid_until)}
                        </span>
                      )}
                      {d.file_size ? <span className="text-navy-500">{fmtSize(d.file_size)}</span> : null}
                      {saved[d.id] ? (
                        <span className="font-medium text-brand-700">✓ no celular</span>
                      ) : saving ? (
                        <span className="text-navy-500">guardando no celular...</span>
                      ) : null}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
