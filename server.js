const express = require("express");
const multer = require("multer");
const path = require("path");
const { extractTextFromFile } = require("./src/extractors");
const { generateCheatsheet } = require("./src/generator");

const app = express();
const port = process.env.PORT || 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
});

app.use(express.static(path.join(__dirname, "public")));

app.post("/api/cheatsheet", upload.single("document"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Upload a PDF or PPTX file first." });
  }

  try {
    const extracted = await extractTextFromFile(req.file);
    const cheatsheet = generateCheatsheet(extracted);

    res.json({
      fileName: req.file.originalname,
      extracted,
      cheatsheet,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to process the file.";

    res.status(400).json({ error: message });
  }
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      error: error.code === "LIMIT_FILE_SIZE" ? "Files must be 20 MB or smaller." : "Upload one document at a time.",
    });
  }
  console.error(error);
  res.status(500).json({ error: "Unable to process the request." });
});

if (require.main === module) {
  app.listen(port, "127.0.0.1", () => {
    console.log(`Cheatsheet app listening on http://localhost:${port}`);
  });
}

module.exports = app;
