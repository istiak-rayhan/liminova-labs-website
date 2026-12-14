/**
 * Rules for the optional file a visitor can attach to a brief.
 * 4 MB keeps the whole request under the hosting platform's upload limit.
 */
export const ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024;

export const ATTACHMENT_TYPES: Record<string, string[]> = {
  "application/pdf": ["pdf"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "image/png": ["png"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/webp": ["webp"],
  "text/plain": ["txt"],
};

export const ATTACHMENT_ACCEPT = Object.values(ATTACHMENT_TYPES)
  .flat()
  .map((ext) => `.${ext}`)
  .join(",");

export const ATTACHMENT_HINT = "PDF, Word, image or text file, up to 4 MB.";

/** Returns an error message, or null when the file is acceptable. */
export function checkAttachment(file: { name: string; type: string; size: number }) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const allowed = ATTACHMENT_TYPES[file.type];
  if (!allowed || !allowed.includes(ext)) {
    return "That file type is not accepted. Use a PDF, Word, image or text file.";
  }
  if (file.size > ATTACHMENT_MAX_BYTES) return "That file is over 4 MB.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

export function safeAttachmentName(name: string) {
  const cleaned = name.replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, " ").trim();
  return cleaned.slice(-120) || "attachment";
}
