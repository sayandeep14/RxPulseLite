import { sql } from "@/lib/db";
import { embedText, isEmbeddingConfigured, toVectorLiteral } from "@/lib/ai/embeddings";

const RETRIEVAL_LIMIT = 5;

// Called once a consultation is signed (i.e. a doctor has actually approved the outcome —
// never on a raw, unreviewed AI assessment). Scoped by patient_account_id when the patient
// has a login account, so it's unified across every doctor they see; otherwise falls back to
// patient_id so it still helps that one doctor on this patient's future visits.
export async function addKnowledgeBaseEntry(params: {
  patientAccountId: number | null;
  patientId: number;
  doctorId: number;
  consultationId: number;
  summary: string;
}): Promise<void> {
  if (!isEmbeddingConfigured()) {
    console.warn("Skipping knowledge base entry — no embedding provider configured (OPENAI_API_KEY missing).");
    return;
  }
  try {
    const embedding = await embedText(params.summary);
    const vectorLiteral = toVectorLiteral(embedding);
    await sql`
      INSERT INTO patient_knowledge_base (patient_account_id, patient_id, doctor_id, consultation_id, summary, embedding)
      VALUES (${params.patientAccountId}, ${params.patientId}, ${params.doctorId}, ${params.consultationId},
        ${params.summary}, ${vectorLiteral}::vector)
    `;
  } catch (err) {
    // A knowledge base write failure must never block signing a prescription.
    console.error("Failed to write knowledge base entry:", err);
  }
}

// Semantic search over this patient's past signed-consultation summaries, most relevant to
// the current complaint/query first. Returns plain summary strings ready to drop into the AI
// prompt. Returns [] if embeddings aren't configured or nothing relevant is on record yet.
export async function retrieveRelevantHistory(params: {
  patientAccountId: number | null;
  patientId: number;
  query: string;
}): Promise<{ summary: string; created_at: string }[]> {
  if (!isEmbeddingConfigured()) return [];
  try {
    const queryEmbedding = await embedText(params.query);
    const queryLiteral = toVectorLiteral(queryEmbedding);
    const rows = params.patientAccountId
      ? await sql`
          SELECT summary, created_at FROM patient_knowledge_base
          WHERE patient_account_id = ${params.patientAccountId}
          ORDER BY embedding <=> ${queryLiteral}::vector ASC
          LIMIT ${RETRIEVAL_LIMIT}
        `
      : await sql`
          SELECT summary, created_at FROM patient_knowledge_base
          WHERE patient_id = ${params.patientId}
          ORDER BY embedding <=> ${queryLiteral}::vector ASC
          LIMIT ${RETRIEVAL_LIMIT}
        `;
    return rows as { summary: string; created_at: string }[];
  } catch (err) {
    console.error("Failed to retrieve knowledge base history:", err);
    return [];
  }
}
