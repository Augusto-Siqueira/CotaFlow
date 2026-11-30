import { createSupabaseServer } from "@/lib/supabaseServer";
import { DRIVER_DOCS_BUCKET } from "@/lib/driverDocs";

export const runtime = "nodejs";

// PDF de um documento dos motoristas. Fica em /motorista/... (e não em /api)
// para o service worker guardar a resposta no celular e abrir sem internet.
// O acesso é o do próprio usuário: o motorista só lê documento ativo e não
// vencido (RLS em driver_documents e no bucket); o admin lê todos.

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Documento não encontrado.", { status: 404 });
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Response("Faça login de novo.", { status: 401 });

  const { data: doc } = await supabase.from("driver_documents").select("title, file_path, file_name").eq("id", id).maybeSingle();
  if (!doc) return new Response("Documento não encontrado ou fora da validade.", { status: 404 });

  const { data: file, error } = await supabase.storage.from(DRIVER_DOCS_BUCKET).download(doc.file_path as string);
  if (error || !file) return new Response("Não foi possível abrir o documento.", { status: 502 });

  const name = String(doc.file_name || `${doc.title}.pdf`).replace(/["\r\n]/g, "");
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-cache",
    },
  });
}
