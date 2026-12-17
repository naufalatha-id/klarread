import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_PAGES = 25;

function normalizeExtractedText(pagesText) {
  return pagesText
    .join('\n\n')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Extracts selectable text from a client-side PDF file using pdfjs-dist.
 * Rejects files > 5 MB, caps processing at 25 pages, and returns actionable English errors
 * for encrypted, corrupted, or scanned image-only PDFs.
 *
 * @param {File} file
 * @returns {Promise<{ text: string, pageCount: number, processedPages: number, wasTruncated: boolean }>}
 */
export async function extractTextFromPdf(file) {
  if (!file) {
    throw new Error('No file was selected.');
  }

  if (file.size > MAX_PDF_BYTES) {
    throw new Error(
      'PDF file exceeds the 5 MB limit. Please upload a smaller document or paste the text directly.'
    );
  }

  let pdfDocument = null;

  try {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    pdfDocument = await loadingTask.promise;

    const totalPages = pdfDocument.numPages || 0;
    const processedPages = Math.min(totalPages, MAX_PDF_PAGES);
    const wasTruncated = totalPages > MAX_PDF_PAGES;
    const pageStrings = [];

    for (let pageNum = 1; pageNum <= processedPages; pageNum += 1) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      let pageBuffer = '';

      for (const item of textContent.items) {
        if (!item || typeof item.str !== 'string') continue;
        pageBuffer += item.str;
        pageBuffer += item.hasEOL ? '\n' : ' ';
      }

      const cleanedPage = pageBuffer.trim();
      if (cleanedPage) {
        pageStrings.push(cleanedPage);
      }
    }

    const normalized = normalizeExtractedText(pageStrings);

    if (!normalized) {
      throw new Error(
        'No selectable text found in this PDF. Scanned image PDFs require OCR, or you can paste the text directly.'
      );
    }

    return {
      text: normalized,
      pageCount: totalPages,
      processedPages,
      wasTruncated,
    };
  } catch (error) {
    if (error?.name === 'PasswordException') {
      throw new Error(
        'This PDF is password-protected. Please unlock it or paste the text directly.'
      );
    }
    if (
      error?.message &&
      (error.message.includes('5 MB limit') ||
        error.message.includes('No selectable text found'))
    ) {
      throw error;
    }
    throw new Error(
      'Unable to read this PDF file. Please verify the document is valid or paste the text directly.'
    );
  } finally {
    if (pdfDocument && typeof pdfDocument.destroy === 'function') {
      try {
        await pdfDocument.destroy();
      } catch {
        // Ignore cleanup failures
      }
    }
  }
}
