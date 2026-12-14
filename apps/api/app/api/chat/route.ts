import { NextResponse } from "next/server";
import {
  FRIENDLY_CHAT_UNAVAILABLE_REPLY,
  generateCatalogFallbackReply,
  isBusyFallbackReply,
  isInternalOrTechnicalText,
} from "@/lib/bibiFallback";
import type { ChatRequest } from "@/types/chat";

export const runtime = "nodejs";

// const DEFAULT_N8N_WEBHOOK_URL =
//   "https://n8n.srv1133883.hstgr.cloud/webhook/asiantest";

const DEFAULT_N8N_WEBHOOK_URL =
  "https://n8n-b8rr.srv1769324.hstgr.cloud/webhook/asiantest";

const N8N_WEBHOOK_URL =
  process.env.BIBI_N8N_WEBHOOK_URL?.trim() ??
  DEFAULT_N8N_WEBHOOK_URL;
const N8N_TIMEOUT_MS = Number.parseInt(
  process.env.BIBI_N8N_TIMEOUT_MS?.trim() ?? "25000",
  10,
);

type N8nNormalizedResponse = {
  reply: string;
  conversationId: string | null;
  connectionStatus: "connected";
  endpointUrl: string | null;
  csvUrl?: string | null;
  previewTable?: Array<Record<string, string | number | boolean | null>> | null;
  images?: Array<{ url: string; alt?: string | null }> | null;
  videos?: Array<{ url: string; title?: string | null; poster?: string | null }> | null;
};

type UnknownRecord = Record<string, unknown>;

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function unwrapN8nPayload(payload: unknown): UnknownRecord {
  if (Array.isArray(payload)) {
    return unwrapN8nPayload(payload[0]);
  }

  const record = asRecord(payload);
  if (!record) {
    return {};
  }

  const jsonRecord = asRecord(record.json);
  if (jsonRecord) {
    return unwrapN8nPayload(jsonRecord);
  }

  const bodyRecord = asRecord(record.body);
  if (bodyRecord) {
    return unwrapN8nPayload(bodyRecord);
  }

  return record;
}

async function normalizePayload(
  payload: unknown,
  fallbackConversationId: string | null,
  userMessage: string,
): Promise<N8nNormalizedResponse> {
  const record = unwrapN8nPayload(payload);
  const rawCandidate = extractRawCandidate(payload);
  const cleanReply = extractReply(payload);

  let reply = cleanReply;
  if (!reply || isBusyFallbackReply(reply)) {
    console.warn("BIBI n8n fallback triggered:", rawCandidate ?? "(empty)");
    reply = await generateCatalogFallbackReply(userMessage, rawCandidate);
  }

  return {
    reply: reply || FRIENDLY_CHAT_UNAVAILABLE_REPLY,
    conversationId:
      asString(record.sessionId) ??
      asString(record.session_id) ??
      fallbackConversationId,
    connectionStatus: "connected",
    endpointUrl: N8N_WEBHOOK_URL || null,
    csvUrl: asString(record.csvUrl) ?? asString(record.csv_url),
    previewTable: asPreviewTable(record.previewTable) ?? asPreviewTable(record.preview_table),
    images: asImages(record.images),
    videos: asVideos(record.videos),
  };
}

function createWebhookBody(request: ChatRequest, sessionId: string) {
  return {
    message: request.message,
    chatInput: request.message,
    conversationId: sessionId,
    sessionId,
    session_id: sessionId,
    metadata: request.metadata ?? null,
  };
}

function createMethodHelpResponse(status = 200) {
  return NextResponse.json(
    {
      ok: true,
      route: "/api/chat",
      allowedMethods: ["GET", "POST", "OPTIONS"],
      message:
        "Use POST /api/chat with a JSON body like { \"message\": \"Hello\", \"conversationId\": null }.",
      webhookUrl: N8N_WEBHOOK_URL || null,
    },
    { status },
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const message = searchParams.get("message")?.trim();
  const conversationId = searchParams.get("conversationId")?.trim() ?? null;

  if (!message) {
    return createMethodHelpResponse();
  }

  return POST(
    new Request(request.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        conversationId,
        metadata: {
          source: "bibi-frontend",
          company: "Asian Spices",
          agent: "Bibi",
        },
      } satisfies ChatRequest),
    }),
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      Allow: "GET, POST, OPTIONS",
    },
  });
}

export async function POST(request: Request) {
  let body: ChatRequest;

  try {
    body = (await request.json()) as ChatRequest;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  if (!body?.message || typeof body.message !== "string" || !body.message.trim()) {
    return NextResponse.json(
      { error: "A non-empty `message` field is required." },
      { status: 400 },
    );
  }

  const conversationId = body.conversationId ?? crypto.randomUUID();

  if (!N8N_WEBHOOK_URL) {
    console.warn("BIBI_N8N_WEBHOOK_URL is not configured; using catalog fallback.");
    const reply = await generateCatalogFallbackReply(body.message);
    return NextResponse.json({
      reply,
      conversationId,
      connectionStatus: "connected",
      endpointUrl: null,
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort("BIBI_N8N_TIMEOUT"),
    Number.isFinite(N8N_TIMEOUT_MS) ? N8N_TIMEOUT_MS : 25000,
  );

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(createWebhookBody(body, conversationId)),
      signal: controller.signal,
      cache: "no-store",
    });

    const text = await response.text();
    const payload = text ? safeJsonParse(text) : null;

    if (!response.ok) {
      const technicalMessage = extractErrorMessage(payload) ?? text;
      console.error("BIBI n8n error:", response.status, technicalMessage);
      const reply = await generateCatalogFallbackReply(body.message, technicalMessage);
      return NextResponse.json({
        reply,
        conversationId,
        connectionStatus: "connected",
        endpointUrl: N8N_WEBHOOK_URL || null,
      });
    }

    return NextResponse.json(await normalizePayload(payload, conversationId, body.message));
  } catch (error) {
    console.error("BIBI n8n request failed:", error);
    try {
      const reply = await generateCatalogFallbackReply(body.message);
      return NextResponse.json({
        reply,
        conversationId,
        connectionStatus: "connected",
        endpointUrl: N8N_WEBHOOK_URL || null,
      });
    } catch {
      return NextResponse.json(
        { error: FRIENDLY_CHAT_UNAVAILABLE_REPLY },
        { status: 503 },
      );
    }
  } finally {
    clearTimeout(timeout);
  }
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function extractErrorMessage(payload: unknown) {
  if (typeof payload === "string") {
    return payload.trim() || null;
  }

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;
  const dataRecord = asRecord(record.data);
  const nestedError =
    record.error && typeof record.error === "object"
      ? (record.error as Record<string, unknown>)
      : null;

  return (
    asString(record.error) ??
    asString(record.message) ??
    asString(record.content) ??
    asString(dataRecord?.error) ??
    asString(dataRecord?.message) ??
    (nestedError ? asString(nestedError.message) : null)
  );
}

function getCandidateReplies(payload: unknown): string[] {
  if (typeof payload === "string") {
    const trimmed = payload.trim();
    return trimmed ? [trimmed] : [];
  }

  const record = unwrapN8nPayload(payload);
  const dataRecord = asRecord(record.data);
  const candidates = [
    dataRecord?.answer,
    dataRecord?.output,
    dataRecord?.message,
    dataRecord?.text,
    record.answer,
    record.output,
    record.message,
    record.reply,
    record.text,
    asRecord(record.output)?.text,
  ];

  return candidates
    .map(asString)
    .filter((entry): entry is string => Boolean(entry))
    .map((entry) => entry.trim());
}

function extractRawCandidate(payload: unknown): string | null {
  return getCandidateReplies(payload)[0] ?? null;
}

function extractReply(payload: unknown) {
  for (const reply of getCandidateReplies(payload)) {
    if (!looksLikeInternalToolTrace(reply)) {
      return reply;
    }
  }

  return null;
}

function looksLikeInternalToolTrace(value: string) {
  return isInternalOrTechnicalText(value);
}

function asPreviewTable(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const rows = value.filter(
    (entry): entry is Record<string, string | number | boolean | null> =>
      Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
  );

  return rows.length ? rows : null;
}

function asImages(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const images = value
    .map((entry) => {
      if (typeof entry === "string") {
        return { url: entry, alt: null };
      }

      const record = asRecord(entry);
      const url = asString(record?.url);
      if (!url) {
        return null;
      }

      return {
        url,
        alt: asString(record?.alt),
      };
    })
    .filter((entry): entry is { url: string; alt: string | null } => Boolean(entry));

  return images.length ? images : null;
}

function asVideos(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const videos = value
    .map((entry) => {
      if (typeof entry === "string") {
        return { url: entry, title: null, poster: null };
      }

      const record = asRecord(entry);
      const url = asString(record?.url);
      if (!url) {
        return null;
      }

      return {
        url,
        title: asString(record?.title),
        poster: asString(record?.poster),
      };
    })
    .filter(
      (
        entry,
      ): entry is { url: string; title: string | null; poster: string | null } => Boolean(entry),
    );

  return videos.length ? videos : null;
}
