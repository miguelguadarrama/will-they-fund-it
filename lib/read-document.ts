/*
 * Extracts text in the browser after the user agrees and submits the document.
 * The PDF and Word readers load only when needed. The file never leaves the device.
 */

/** The longest idea we check. It also keeps the cost of each AI call predictable. */
export const MAX_IDEA_LENGTH = 6000;

export const DOCUMENT_TYPES = ".pdf,.docx,.txt,.md";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** A small Word file can unpack to something huge, so the unpacked size has a limit too. */
const MAX_XML_BYTES = 20 * 1024 * 1024;

export type DocumentResult =
  | { ok: true; text: string; shortened: boolean }
  | { ok: false; message: string };

const READERS: Record<string, (file: File) => Promise<string>> = {
  pdf: readPdf,
  docx: async (file) => readDocx(new Uint8Array(await file.arrayBuffer())),
  txt: (file) => file.text(),
  md: (file) => file.text(),
};

export async function readDocument(file: File): Promise<DocumentResult> {
  const extension = file.name.split(".").pop()!.toLowerCase();
  if (!Object.hasOwn(READERS, extension)) {
    return { ok: false, message: "Choose a PDF, Word (.docx) or text file." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, message: "That file is over 10 MB. Choose a smaller one, or paste the text instead." };
  }

  try {
    const text = tidy(await READERS[extension](file));
    if (!text) {
      return { ok: false, message: "We couldn’t find any text in that file. If it’s a scan, type or paste your idea instead." };
    }
    return { ok: true, ...shorten(text) };
  } catch {
    return { ok: false, message: "We couldn’t open that file. It may be damaged or need a password. Try another, or paste the text instead." };
  }
}

export function tidy(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Cuts long text at the end of a word. */
export function shorten(text: string, max = MAX_IDEA_LENGTH): { text: string; shortened: boolean } {
  if (text.length <= max) return { text, shortened: false };
  const cut = text.slice(0, max + 1).search(/\s\S*$/);
  return { text: text.slice(0, cut > 0 ? cut : max).trimEnd(), shortened: true };
}

/** A .docx file is a zip, and its words are in the <w:t> elements of one XML file inside. */
export async function readDocx(bytes: Uint8Array): Promise<string> {
  const { strFromU8, unzipSync } = await import("fflate");
  const path = "word/document.xml";
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => name === path && originalSize <= MAX_XML_BYTES,
  });
  if (!files[path]) throw new Error("No readable Word document in this file");

  let text = "";
  const parts = strFromU8(files[path]).matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)\b[^>]*>|<\/w:p>/g);
  for (const [, words, space] of parts) {
    text += words !== undefined ? decodeXml(words) : space === "tab" ? " " : "\n";
  }
  return text;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodeXml(text: string): string {
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (match, hex, decimal, name) => {
    if (name) return ENTITIES[name] ?? match;
    return String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal));
  });
}

async function readPdf(file: File): Promise<string> {
  // The legacy build also runs in older browsers, and its worker keeps the page responsive.
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const task = getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    let text = "";
    // Stop once there is enough: the rest of a long proposal would only be cut.
    for (let n = 1; n <= pdf.numPages && text.length <= MAX_IDEA_LENGTH; n++) {
      const { items } = await (await pdf.getPage(n)).getTextContent();
      // Lines are joined, because a PDF breaks them mid-sentence.
      text += items.map((item) => ("str" in item ? item.str + (item.hasEOL ? " " : "") : "")).join("") + "\n\n";
    }
    return text;
  } finally {
    await task.destroy();
  }
}
