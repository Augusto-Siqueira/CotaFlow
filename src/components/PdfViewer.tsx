"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/Button";
import { loadPdfjs } from "@/lib/pdfjs";

// Mostra um PDF dentro do app (pdf.js), igual no Android e no iPhone e sem
// internet: o arquivo vem de `url`, que o service worker serve do celular.
// Versão "legacy" do pdf.js para funcionar também em celulares mais antigos.

const ZOOMS = [1, 1.5, 2, 3];

export function PdfViewer({ url, onLoaded }: { url: string; onLoaded?: (pages: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0);
  const [state, setState] = useState<{ status: "loading" | "ok" | "error"; pages?: number; error?: string }>({ status: "loading" });
  const docRef = useRef<{ numPages: number; getPage: (n: number) => Promise<PdfPage> } | null>(null);
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);

  // Carrega o arquivo uma vez.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          // Só mostra a mensagem quando é texto curto (a nossa); página de erro em HTML não.
          const plain = (res.headers.get("content-type") ?? "").startsWith("text/plain");
          const msg = plain ? (await res.text().catch(() => "")).slice(0, 200) : "";
          throw new Error(msg || `Tente de novo em instantes (erro ${res.status}).`);
        }
        const data = new Uint8Array(await res.arrayBuffer());
        const pdfjs = await loadPdfjs();
        const doc = await pdfjs.getDocument({ data }).promise;
        if (cancelled) return;
        docRef.current = doc as unknown as typeof docRef.current;
        setState({ status: "ok", pages: doc.numPages });
        onLoadedRef.current?.(doc.numPages);
      } catch (e) {
        if (!cancelled) setState({ status: "error", error: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  // Desenha as páginas na largura da tela × zoom.
  useEffect(() => {
    const doc = docRef.current;
    const box = boxRef.current;
    if (state.status !== "ok" || !doc || !box) return;
    let cancelled = false;
    (async () => {
      box.innerHTML = "";
      const width = box.clientWidth * ZOOMS[zoom];
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      for (let n = 1; n <= doc.numPages && !cancelled; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: (width / base.width) * dpr });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        canvas.style.width = `${Math.floor(vp.width / dpr)}px`;
        canvas.style.height = `${Math.floor(vp.height / dpr)}px`;
        canvas.className = "mb-3 block rounded-md bg-white shadow";
        canvas.setAttribute("aria-label", `Página ${n}`);
        box.appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext("2d")!, viewport: vp }).promise;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.status, zoom]);

  if (state.status === "error") {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700">
        Não foi possível abrir o documento. {state.error}
      </div>
    );
  }

  return (
    <div>
      {state.status === "ok" && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs text-navy-500">
            {state.pages} página{state.pages === 1 ? "" : "s"}
          </span>
          <span className="flex items-center gap-2">
            <button type="button" className={buttonClasses("secondary", "sm")} disabled={zoom === 0} onClick={() => setZoom((z) => Math.max(0, z - 1))}>
              Diminuir
            </button>
            <span className="w-12 text-center text-xs text-navy-600">{Math.round(ZOOMS[zoom] * 100)}%</span>
            <button type="button" className={buttonClasses("secondary", "sm")} disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))}>
              Aumentar
            </button>
          </span>
        </div>
      )}
      {state.status === "loading" && <p className="py-10 text-center text-sm text-navy-500">Abrindo o documento...</p>}
      <div className="overflow-x-auto">
        <div ref={boxRef} className="w-full" />
      </div>
    </div>
  );
}

interface PdfPage {
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => { promise: Promise<void> };
}
