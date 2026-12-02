import path from 'node:path';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';

const { PDFParse } = require('pdf-parse');

async function ensureOcrLanguages(cachePath: string) {
  for (const language of ['fra', 'eng']) {
    const destination = path.join(cachePath, `${language}.traineddata`);
    if (fs.existsSync(destination) && fs.statSync(destination).size > 1000) continue;
    const url = `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`;
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Modèle OCR ${language} indisponible (${response.status}).`);
    const compressed = Buffer.from(await response.arrayBuffer());
    const data = gunzipSync(compressed);
    fs.writeFileSync(destination, data);
  }
}

function tableFromOcrBlocks(blocks: any[]): string[][][] {
  const rows: { y: number; cells: string[] }[] = [];
  for (const block of blocks || []) {
    for (const paragraph of block.paragraphs || []) {
      for (const line of paragraph.lines || []) {
        const words = (line.words || [])
          .filter((word: any) => word.text && word.bbox)
          .sort((a: any, b: any) => a.bbox.x0 - b.bbox.x0);
        if (words.length < 2) continue;
        const cells: string[] = [];
        let cell = String(words[0].text);
        let right = Number(words[0].bbox.x1);
        for (const word of words.slice(1)) {
          if (Number(word.bbox.x0) - right > 34) {
            cells.push(cell.trim());
            cell = String(word.text);
          } else cell += ` ${word.text}`;
          right = Number(word.bbox.x1);
        }
        cells.push(cell.trim());
        if (cells.length > 1) rows.push({ y: Number(line.bbox?.y0) || 0, cells });
      }
    }
  }
  rows.sort((a, b) => a.y - b.y);
  const tables: string[][][] = [];
  let table: string[][] = [];
  let previousY = -1;
  for (const row of rows) {
    if (previousY >= 0 && row.y - previousY > 70) {
      if (table.length > 1) tables.push(table);
      table = [];
    }
    table.push(row.cells);
    previousY = row.y;
  }
  if (table.length > 1) tables.push(table);
  return tables;
}

export type ExtractedDocument = {
  text: string;
  pages: string[];
  tables: string[][][];
  scanned: boolean;
  pagesOcr: number;
  warning: string | null;
};

/** Extracts text and rows from native PDFs, then uses OCR on scanned pages with little text. */
export async function extractDocument(buffer: Buffer): Promise<ExtractedDocument> {
  const parser = new PDFParse({ data: buffer });
  try {
    const textResult = await parser.getText();
    const tableResult = await parser.getTable().catch(() => ({ pages: [] }));
    const tables: string[][][] = (tableResult.pages || [])
      .flatMap((page: any) => page.tables || [])
      .map((table: any) =>
        (table || []).map((row: any) =>
          (Array.isArray(row) ? row : []).map((cell: any) =>
            String(cell?.text ?? cell ?? '')
              .replace(/\s+/g, ' ')
              .trim()
          )
        )
      )
      .filter((table: string[][]) => table.some((row) => row.some(Boolean)));

    let text = String(textResult.text || '').trim();
    const pageTexts: string[] = (textResult.pages || []).map((page: any) =>
      String(page.text || '')
    );
    const allSparsePages = pageTexts
      .map((pageText: string, index: number) => ({ pageText, index }))
      .filter(({ pageText }: any) => pageText.replace(/\s/g, '').length < 35);
    const sparsePages = allSparsePages.slice(0, 15);
    let pagesOcr = 0;
    let warning: string | null = null;
    const ocrTables: string[][][] = [];

    if (sparsePages.length) {
      try {
        const screenshot = await parser.getScreenshot({
          partial: sparsePages.map(({ index }: any) => index + 1),
          desiredWidth: 1600,
          imageBuffer: true,
          imageDataUrl: false,
        });
        const { createWorker } = await import('tesseract.js');
        const cachePath = path.resolve(process.cwd(), 'server/tesseract-cache');
        fs.mkdirSync(cachePath, { recursive: true });
        await ensureOcrLanguages(cachePath);
        const worker = await createWorker('fra+eng', undefined, {
          cachePath,
          errorHandler: (error: unknown) => console.error('Worker OCR', error),
        });
        try {
          const ocr: string[] = [];
          for (const page of screenshot.pages || []) {
            if (!page.data) continue;
            const result = await worker.recognize(page.data, {}, { blocks: true });
            const pageText = String(result.data.text || '').trim();
            ocr.push(pageText);
            const detectedTables = tableFromOcrBlocks(result.data.blocks || []);
            if (detectedTables.length) ocrTables.push(...detectedTables);
            const pageNumber = sparsePages[pagesOcr]?.index;
            if (pageNumber !== undefined) pageTexts[pageNumber] = pageText;
            pagesOcr++;
          }
          if (ocr.some(Boolean)) text = pageTexts.join('\n\f');
        } finally {
          await worker.terminate();
        }
      } catch (error) {
        console.error('OCR indisponible pour le PDF importé', error);
        warning =
          'L’OCR n’a pas pu lire certaines pages scannées. Vérifiez les champs extraits ou saisissez leur contenu manuellement.';
      }
      if (allSparsePages.length > 15) {
        warning = [
          warning,
          'Toutes les pages scannées n’ont pas été analysées (maximum 15 pages par import).',
        ]
          .filter(Boolean)
          .join(' ');
      }
    }
    return {
      text,
      pages: pageTexts,
      tables: [...tables, ...ocrTables],
      scanned: sparsePages.length > 0,
      pagesOcr,
      warning,
    };
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}
