const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
]);

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export interface ParsedImageSuccess {
  ok: true;
  base64Data: string;
  mimeType: string;
}

export interface ParsedImageError {
  ok: false;
  status: number;
  error: string;
}

export type ParsedImageResult = ParsedImageSuccess | ParsedImageError;

/**
 * Validates a Base64 image payload (with or without data URL prefix) and enforces the 4 MB limit.
 */
export function parseAndValidateImageBase64(
  rawInput: unknown,
  declaredMime?: string
): ParsedImageResult {
  if (typeof rawInput !== "string" || !rawInput.trim()) {
    return {
      ok: false,
      status: 400,
      error: "กรุณาอัปโหลดรูปภาพเอกสารก่อนส่งวิเคราะห์",
    };
  }

  const trimmed = rawInput.trim();
  const dataUrlMatch = /^data:([^;]+);base64,(.+)$/i.exec(trimmed);
  const mimeRaw = dataUrlMatch
    ? dataUrlMatch[1].toLowerCase()
    : (declaredMime || "image/jpeg").toLowerCase();
  const base64Data = (dataUrlMatch ? dataUrlMatch[2] : trimmed).replace(
    /\s+/g,
    ""
  );

  if (!base64Data) {
    return {
      ok: false,
      status: 400,
      error: "ข้อมูลรูปภาพ Base64 ไม่ถูกต้อง",
    };
  }

  const mimeType = mimeRaw === "image/jpg" ? "image/jpeg" : mimeRaw;
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      status: 400,
      error: "รองรับเฉพาะไฟล์รูปภาพ JPEG, PNG, WEBP หรือ HEIC เท่านั้น",
    };
  }

  const byteLength = Buffer.byteLength(base64Data, "base64");
  if (byteLength === 0) {
    return {
      ok: false,
      status: 400,
      error: "ไฟล์รูปภาพว่างเปล่าหรือไม่ถูกต้อง",
    };
  }
  if (byteLength > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "ขนาดรูปภาพเกิน 4 MB กรุณาย่อขนาดภาพก่อนส่งอีกครั้ง",
    };
  }

  return { ok: true, base64Data, mimeType };
}
