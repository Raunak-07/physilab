import { randomUUID } from "node:crypto";
const types = [
  { ext: "png", magic: [0x89, 0x50, 0x4e, 0x47] },
  { ext: "jpg", magic: [0xff, 0xd8, 0xff] },
  { ext: "pdf", magic: [0x25, 0x50, 0x44, 0x46] },
];
/** checks content, not the client's name or MIME type; returns a safe file name */
export function checkUpload(data: Buffer, maxBytes = 2_000_000) {
  const t = types.find((t) => t.magic.every((b, i) => data[i] === b));
  return t && data.length <= maxBytes ? `${randomUUID()}.${t.ext}` : null;
}
