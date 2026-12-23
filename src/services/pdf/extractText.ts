
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface PdfTextItem {
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface PdfPage {
    pageNumber: number;
    items: PdfTextItem[];
}

export interface ExtractedPdf {
    pages: PdfPage[];
    fullText: string;
}

export async function extractText(buffer: Buffer): Promise<ExtractedPdf> {
    const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;

    const pages: PdfPage[] = [];

    try {
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();

            const items: PdfTextItem[] = content.items
                .filter((item) => 'str' in item)
                .map((item) => {
                    const textItem = item as {
                        str: string;
                        transform: number[];
                        width: number;
                        height: number;
                    };

                    return {
                        text: textItem.str,
                        x: textItem.transform[4] ?? 0,
                        y: textItem.transform[5] ?? 0,
                        width: textItem.width,
                        height: textItem.height,
                    };
                });

            pages.push({
                pageNumber,
                items,
            });

            page.cleanup();
        }

        const fullText = pages
            .map((page) =>
                page.items.map((item) => item.text).join(' ')
            )
            .join('\n');

        return {
            pages,
            fullText,
        };
    } finally {
        await loadingTask.destroy();
    }
}
