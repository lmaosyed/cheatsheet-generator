const { PDFParse } = require("pdf-parse");
const JSZip = require("jszip");

const SUPPORTED_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

function normalizeText(value) {
  return value
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripXmlTags(value) {
  return value
    .replace(/<a:tab\/>/g, " ")
    .replace(/<\/a:p>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function extractPdf(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return {
      type: "pdf",
      pageCount: result.total || 0,
      text: normalizeText(result.text || ""),
    };
  } finally {
    await parser.destroy();
  }
}

async function extractPptx(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const slideEntries = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((left, right) => {
      const leftNumber = Number(left.match(/slide(\d+)\.xml$/)?.[1] || 0);
      const rightNumber = Number(right.match(/slide(\d+)\.xml$/)?.[1] || 0);

      return leftNumber - rightNumber;
    });

  const slides = [];

  for (const entry of slideEntries) {
    const xml = await zip.file(entry).async("string");
    const text = normalizeText(stripXmlTags(xml));

    if (text) {
      slides.push(text);
    }
  }

  return {
    type: "pptx",
    pageCount: slides.length,
    text: slides.join("\n\n"),
  };
}

async function extractTextFromFile(file) {
  if (!SUPPORTED_TYPES.has(file.mimetype)) {
    const extension = file.originalname.split(".").pop()?.toLowerCase();
    if (extension !== "pdf" && extension !== "pptx") {
      throw new Error("Only PDF and PPTX files are supported in this version.");
    }
  }

  const extension = file.originalname.split(".").pop()?.toLowerCase();

  if (extension === "pdf") {
    return extractPdf(file.buffer);
  }

  if (extension === "pptx") {
    return extractPptx(file.buffer);
  }

  throw new Error("Unsupported file type. Use a PDF or PPTX file.");
}

module.exports = {
  extractTextFromFile,
};
