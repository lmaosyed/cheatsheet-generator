const { test } = require('node:test');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const app = require('../server');
const { extractTextFromFile } = require('../src/extractors');

function samplePdf() {
  const stream = 'BT /F1 12 Tf 72 720 Td (Distributed systems use logical clocks.) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const start = Buffer.byteLength(pdf);
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  pdf += offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return Buffer.from(pdf);
}

test('extracts text from a real PDF using the installed parser API', async () => {
  const result = await extractTextFromFile({ originalname: 'notes.pdf', mimetype: 'application/pdf', buffer: samplePdf() });
  assert.equal(result.pageCount, 1);
  assert.match(result.text, /logical clocks/);
});

test('uploads PPTX through HTTP and returns a structured cheatsheet', async () => {
  const zip = new JSZip();
  zip.file('ppt/slides/slide1.xml', '<p:sld><a:p><a:t>Logical clocks order events in distributed systems.</a:t></a:p></p:sld>');
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const body = new FormData();
    body.append('document', new Blob([buffer]), 'notes.pptx');
    const url = `http://127.0.0.1:${server.address().port}/api/cheatsheet`;
    const response = await fetch(url, { method: 'POST', body });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.extracted.pageCount, 1);
    assert.ok(result.cheatsheet.keyConcepts.length > 0);
    const empty = await fetch(url, { method: 'POST' });
    assert.equal(empty.status, 400);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
