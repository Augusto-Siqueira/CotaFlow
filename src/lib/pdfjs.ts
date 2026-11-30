// pdf.js (versão "legacy", para celulares mais antigos), carregado só quando precisa.
// O endereço do worker sai daqui para o app poder guardá-lo no celular antes
// (lista de documentos) e o leitor abrir sem internet.

export function pdfWorkerUrl() {
  return new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
}

export async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl();
  return pdfjs;
}
