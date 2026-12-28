export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_UPLOAD_TOTAL = 20 * 1024 * 1024;
export const ACCEPTED_FILES = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif";

export function formatFileSize(bytes: number): string {
  const kb = bytes / 1024;
  return kb < 1024
    ? `${Math.max(1, Math.round(kb))} Ko`
    : `${(kb / 1024).toFixed(1).replace(".", ",")} Mo`;
}

/** Identifies a file by its content. The name and declared type are the sender's word only. */
export function detectMime(bytes: Uint8Array): string | null {
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...bytes.subarray(from, to));
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /^(heic|heix|hevc|mif1|msf1)$/.test(ascii(8, 12)))
    return "image/heic";
  return null;
}
