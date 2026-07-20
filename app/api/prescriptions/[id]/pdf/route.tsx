import { NextRequest, NextResponse } from "next/server";
import { renderToStream } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { PrescriptionPdf } from "@/lib/pdf/PrescriptionPdf";
import { extractSymptomsSummary } from "@/lib/consultation-summary";
import { hasConsultationAccess } from "@/lib/consultation-access";
import type { ChatMessage, Prescription } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/prescriptions/[id]/pdf">) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const { id } = await ctx.params;
    const rows = await sql`
      SELECT pr.*, p.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender, p.phone AS patient_phone, p.email AS patient_email,
        d.name AS doctor_name, d.specialty AS doctor_specialty, c.messages AS consultation_messages,
        c.id AS consultation_id_ref
      FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      JOIN doctors d ON d.id = pr.doctor_id
      JOIN consultations c ON c.id = pr.consultation_id
      WHERE pr.id = ${id}
    `;
    if (rows.length === 0) return fail("Prescription not found", 404);
    const allowed = await hasConsultationAccess(rows[0].consultation_id_ref, session.doctorId);
    if (!allowed) return fail("Prescription not found", 404);
    const { consultation_messages, consultation_id_ref, ...rest } = rows[0];
    const prescription = {
      ...rest,
      symptoms: extractSymptomsSummary(consultation_messages as ChatMessage[]),
    } as Prescription;

    const hasContact = !!(prescription.patient_phone || prescription.patient_email);
    const qrUrl =
      hasContact && prescription.share_token ? `${req.nextUrl.origin}/rx/${prescription.share_token}` : null;
    const qrDataUrl = qrUrl ? await QRCode.toDataURL(qrUrl, { margin: 0, width: 200 }) : null;

    const stream = await renderToStream(
      <PrescriptionPdf prescription={prescription} qrDataUrl={qrDataUrl} qrUrl={qrUrl} />
    );
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk as Buffer);
    }
    const buffer = Buffer.concat(chunks);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="prescription-${prescription.patient_name.replace(/\s+/g, "_")}-${id}.pdf"`,
        "Content-Length": String(buffer.length),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
