import OpenAI from "openai";

const EMBEDDING_MODEL = "text-embedding-3-small";

export function isEmbeddingConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY;
}

export async function embedText(text: string): Promise<number[]> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const res = await client.embeddings.create({ model: EMBEDDING_MODEL, input: text });
  return res.data[0].embedding;
}

// pgvector accepts a bracketed literal like "[0.1,0.2,...]" cast to ::vector. The join is
// purely numeric (no user-controlled text), so this is safe to splice into SQL text.
export function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}
