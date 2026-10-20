export async function readPdf(file: File) {
  if (file.size > 10 * 1024 * 1024) throw new Error('PDFs must be 10 MB or smaller.');
  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (new TextDecoder().decode(header) !== '%PDF-') throw new Error('Choose a valid PDF file.');

  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  try {
    if (pdf.numPages > 100) throw new Error('PDFs can contain up to 100 pages.');
    const pages: string[] = [];
    let length = 0;
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const { items } = await page.getTextContent();
      const text = items.map((item) => ('str' in item ? item.str : '')).join(' ').trim();
      length += text.length;
      if (length > 60_000) throw new Error('This PDF has too much text for one chat message (maximum 60,000 characters).');
      if (text) pages.push(`[Page ${pageNo}] ${text}`);
    }
    if (!pages.length) throw new Error('This PDF has no selectable text. Scanned PDFs need OCR before they can be read.');
    return pages.join('\n\n');
  } finally {
    await pdf.destroy();
  }
}
