import fs from "node:fs/promises";
import { getDb } from "@/db/client";
import { documentPath, getDocument } from "@/server/documents";

/** Opens an uploaded file in the browser, or downloads it with ?download=1. */
export async function GET(request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const id = Number((await ctx.params).id);
  const doc = Number.isInteger(id) ? getDocument(getDb(), id) : undefined;
  if (!doc) return new Response("Document introuvable.", { status: 404 });

  let bytes: Buffer<ArrayBuffer>;
  try {
    bytes = await fs.readFile(documentPath(doc.storedName));
  } catch {
    return new Response("Le fichier est introuvable sur le disque.", { status: 404 });
  }

  // Most browsers cannot display HEIC photos.
  const download =
    new URL(request.url).searchParams.has("download") || doc.mimeType === "image/heic";
  return new Response(bytes, {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(doc.fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
