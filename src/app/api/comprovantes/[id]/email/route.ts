import { createTransport } from "nodemailer";
import { requireRole, supabaseAdmin } from "@/lib/supabaseAdmin";
import { parseEmailList, proofEmailCc, proofEmailDraft } from "@/lib/deliveryProof";

export const runtime = "nodejs";

// Envia o comprovante de entrega por e-mail pelo Gmail da empresa, com as fotos
// do canhoto e do ticket ANEXADAS, e cópia para o atendimento mais as cópias
// do cadastro do cliente (proof_email_cc).
// Configuração no servidor (Railway, serviço do site): GMAIL_USER e
// GMAIL_APP_PASSWORD (senha de app do Google, nunca a senha normal da conta).
const STAFF = ["admin", "comercial", "logistica", "manutencao", "abastecimento"];

// O cliente do portal também envia, mas com travas no servidor: só comprovante
// das empresas ligadas a ele, SEMPRE para o e-mail de comprovantes do cadastro
// do cliente (não escolhe destinatário) e com o assunto/texto padrão.
type Admin = ReturnType<typeof supabaseAdmin>;

/** E-mails do cadastro do cliente da carga: destinatários e cópias. */
async function clientProofEmails(admin: Admin, clientName: string): Promise<{ to: string[]; cc: string | null }> {
  const name = clientName.trim();
  if (!name) return { to: [], cc: null };
  const { data } = await admin.from("clients").select("name, trade_name, proof_email, proof_email_cc");
  const found = ((data ?? []) as { name: string; trade_name: string | null; proof_email: string | null; proof_email_cc: string | null }[]).find(
    (c) => (c.trade_name ?? "").trim() === name || c.name.trim() === name
  );
  return { to: parseEmailList(found?.proof_email), cc: found?.proof_email_cc ?? null };
}

async function portalCanSee(admin: Admin, userId: string, clientName: string) {
  const { data } = await admin.from("client_portal_links").select("client_name").eq("user_id", userId).eq("client_name", clientName).maybeSingle();
  return Boolean(data);
}

/** Para o portal: para quem o comprovante vai e quando foi o último envio. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([...STAFF, "cliente"], "Seu perfil não envia comprovantes.");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const admin = supabaseAdmin();
  const { data: proof } = await admin.from("delivery_proofs").select("id, loading_schedules(client_name)").eq("id", id).maybeSingle();
  const clientName = (proof?.loading_schedules as unknown as { client_name: string } | null)?.client_name ?? "";
  if (!proof || (auth.user.app_metadata?.role === "cliente" && !(await portalCanSee(admin, auth.user.id, clientName)))) {
    return Response.json({ error: "Comprovante não encontrado." }, { status: 404 });
  }
  const { to, cc: clientCc } = await clientProofEmails(admin, clientName);
  const { data: last } = await admin
    .from("delivery_proof_emails")
    .select("sent_at, to_addresses, manual")
    .eq("proof_id", id)
    .order("sent_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return Response.json(
    { to, cc: proofEmailCc(clientCc, to), lastSent: last ?? null, configured: Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

function htmlFromText(text: string): string {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<div style="font-family:Arial,sans-serif;font-size:14px">${esc.replace(/\n/g, "<br>")}</div>`;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([...STAFF, "cliente"], "Seu perfil não envia comprovantes.");
  if (!auth.ok) return auth.response;
  const isPortal = auth.user.app_metadata?.role === "cliente";
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { to?: unknown; subject?: unknown; text?: unknown; manual?: unknown } | null;

  // Equipe: registrar que o comprovante já foi enviado por fora do CotaFlow
  // (Outlook etc.), para aparecer como enviado no portal e no KM Btech.
  if (body?.manual === true) {
    if (isPortal) return Response.json({ error: "Seu perfil não pode fazer isso." }, { status: 403 });
    const admin = supabaseAdmin();
    const { data: proof } = await admin.from("delivery_proofs").select("id, schedule_id").eq("id", id).maybeSingle();
    if (!proof) return Response.json({ error: "Comprovante não encontrado." }, { status: 404 });
    const { data: already } = await admin.from("delivery_proof_emails").select("id").eq("proof_id", id).limit(1);
    if (already?.length) return Response.json({ error: "Este comprovante já consta como enviado." }, { status: 409 });
    const who = (auth.user.user_metadata?.name as string | undefined) ?? auth.user.email ?? null;
    const { data: row, error } = await admin
      .from("delivery_proof_emails")
      .insert({ proof_id: id, schedule_id: proof.schedule_id, sent_by: auth.user.id, sent_by_name: who, to_addresses: [], cc_addresses: [], subject: "Enviado por fora do CotaFlow (marcado pela equipe)", attachments: 0, manual: true })
      .select("sent_at")
      .single();
    if (error) return Response.json({ error: "Não foi possível marcar." }, { status: 500 });
    return Response.json({ ok: true, manual: true, sent_at: row.sent_at });
  }

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    return Response.json(
      { error: "Envio de e-mail ainda não configurado no servidor (GMAIL_USER e GMAIL_APP_PASSWORD).", notConfigured: true },
      { status: 503 }
    );
  }

  const admin = supabaseAdmin();
  const { data: proof } = await admin
    .from("delivery_proofs")
    .select("id, schedule_id, destination, client_name, invoice_number, cte_number, invoice_weight_kg, unloaded_weight_kg, photos, loading_schedules(client_name)")
    .eq("id", id)
    .maybeSingle();
  if (!proof) return Response.json({ error: "Comprovante não encontrado." }, { status: 404 });

  // Cliente da carga: as cópias do cadastro valem para a equipe e para o portal.
  const company = (proof.loading_schedules as unknown as { client_name: string } | null)?.client_name ?? "";
  const registered = await clientProofEmails(admin, company);
  let to: string[];
  let subject: string;
  let text: string;
  if (isPortal) {
    if (!(await portalCanSee(admin, auth.user.id, company))) return Response.json({ error: "Comprovante não encontrado." }, { status: 404 });
    to = registered.to;
    if (to.length === 0) {
      return Response.json({ error: "Esta empresa não tem e-mail de comprovantes cadastrado. Fale com a Transbochnia." }, { status: 400 });
    }
    ({ subject, text } = proofEmailDraft({
      destination: proof.destination,
      client_name: proof.client_name,
      invoice_number: proof.invoice_number,
      cte_number: proof.cte_number,
      invoice_weight_kg: proof.invoice_weight_kg,
      unloaded_weight_kg: proof.unloaded_weight_kg,
    }));
  } else {
    to = parseEmailList(Array.isArray(body?.to) ? body!.to.join(";") : String(body?.to ?? ""));
    subject = String(body?.subject ?? "").trim();
    text = String(body?.text ?? "").trim();
    if (to.length === 0) return Response.json({ error: "Informe pelo menos um destinatário válido." }, { status: 400 });
    if (!subject) return Response.json({ error: "Informe o assunto." }, { status: 400 });
  }

  // Fotos do armazenamento interno, anexadas ao e-mail.
  const photos = (proof.photos as string[] | null) ?? [];
  // Nome do anexo = número da nota fiscal digitado pelo motorista (só o número).
  const nf = String(proof.invoice_number ?? "").trim().replace(/[\/:*?"<>|\s]+/g, "") || "comprovante";
  const attachments: { filename: string; content: Buffer; contentType: string }[] = [];
  for (let i = 0; i < photos.length; i++) {
    const { data: blob, error } = await admin.storage.from("driver-photos").download(photos[i]);
    if (error || !blob) return Response.json({ error: "Não foi possível ler as fotos do comprovante." }, { status: 502 });
    attachments.push({
      // Mais de uma foto: a primeira leva só o número; as outras, "-2", "-3"...
      filename: `${nf}${i > 0 ? `-${i + 1}` : ""}.jpg`,
      content: Buffer.from(await blob.arrayBuffer()),
      contentType: "image/jpeg",
    });
  }

  const cc = proofEmailCc(registered.cc, to);
  let messageId: string | null = null;
  try {
    const transport = createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    const info = await transport.sendMail({
      from: `"Transbochnia - Comprovantes" <${user}>`,
      to,
      cc,
      subject,
      text,
      html: htmlFromText(text),
      attachments,
    });
    messageId = info.messageId ?? null;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "erro";
    return Response.json(
      {
        error: /auth|credentials|password|535/i.test(msg)
          ? "O Gmail recusou o login. Confira GMAIL_USER e a senha de app no Railway."
          : `O e-mail não foi enviado (${msg}).`,
      },
      { status: 502 }
    );
  }

  const who = (auth.user.user_metadata?.name as string | undefined) ?? auth.user.email ?? null;
  const name = isPortal && who ? `${who} (portal do cliente)` : who;
  const { data: row } = await admin
    .from("delivery_proof_emails")
    .insert({
      proof_id: proof.id,
      schedule_id: proof.schedule_id,
      sent_by: auth.user.id,
      sent_by_name: name,
      to_addresses: to,
      cc_addresses: cc,
      subject,
      attachments: attachments.length,
      message_id: messageId,
    })
    .select("sent_at")
    .single();

  return Response.json({ ok: true, sent_at: row?.sent_at ?? new Date().toISOString(), to, cc, attachments: attachments.length });
}

/** Equipe (admin e logística): desfaz a marcação manual de "enviado por fora". */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["admin", "logistica"], "Seu perfil não pode fazer isso.");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const { error } = await supabaseAdmin().from("delivery_proof_emails").delete().eq("proof_id", id).eq("manual", true);
  if (error) return Response.json({ error: "Não foi possível desfazer." }, { status: 500 });
  return Response.json({ ok: true });
}
