"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { PdfViewer } from "@/components/PdfViewer";
import { useAuth } from "@/lib/auth";
import { readCached } from "@/lib/offline/refdata";
import { docFileUrl, validityLabel, validityState, type DriverDocument } from "@/lib/driverDocs";

// Um documento aberto dentro do app (pdf.js). É uma tela só para todos os
// documentos (?id=), que o celular guarda uma vez: assim abre sem internet.
// Os dados vêm da lista guardada no celular.

function Viewer() {
  const id = useSearchParams().get("id") ?? "";
  const { user, isDriver, loading: authLoading } = useAuth();
  const [doc, setDoc] = useState<DriverDocument | null | undefined>(undefined);

  useEffect(() => {
    if (!user || !isDriver) return;
    let cancel = false;
    readCached<DriverDocument[]>(`${user.id}:docs`).then((r) => {
      if (!cancel) setDoc(r?.data.find((d) => d.id === id) ?? null);
    });
    return () => {
      cancel = true;
    };
  }, [user, isDriver, id]);

  if (authLoading || (isDriver && doc === undefined)) return null;
  if (!isDriver || !doc) {
    return (
      <div className="mx-auto w-full max-w-md px-6 py-16 text-center">
        <h1 className="text-lg font-semibold text-navy-900">Documento não encontrado</h1>
        <p className="mt-2 text-sm text-navy-500">Volte para a lista de documentos e tente de novo.</p>
        <ButtonLink href="/motorista/documentos" variant="secondary" size="sm" className="mt-4">
          Voltar
        </ButtonLink>
      </div>
    );
  }

  const url = docFileUrl(doc);
  const st = validityState(doc.valid_until);
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-3 py-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <ButtonLink href="/motorista/documentos" variant="secondary" size="sm">
          Voltar
        </ButtonLink>
        <a href={url} download={doc.file_name || `${doc.title}.pdf`} className="text-sm font-medium text-brand-700 underline">
          Baixar PDF
        </a>
      </div>
      <h1 className="text-lg font-semibold text-navy-900">{doc.title}</h1>
      {st !== "sem" && (
        <p className={`mt-0.5 text-xs ${st === "vencendo" ? "font-medium text-amber-800" : "text-navy-500"}`}>{validityLabel(doc.valid_until)}</p>
      )}
      <div className="mt-3">
        <PdfViewer url={url} />
      </div>
    </div>
  );
}

export default function DocumentoMotoristaPage() {
  return (
    <Suspense fallback={null}>
      <Viewer />
    </Suspense>
  );
}
