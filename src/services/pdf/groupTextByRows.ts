
import type { PdfPage, PdfTextItem } from './extractText.js';

export interface PdfTextRow {
    y: number;
    items: PdfTextItem[];
    text: string;
}

const ROW_Y_TOLERANCE = 3;

export function groupTextByRows(page: PdfPage): PdfTextRow[] {
    const rows: PdfTextRow[] = [];

    // Sortujemy elementy od góry strony do dołu.
    const sortedItems = [...page.items].sort((a, b) => {
        if (Math.abs(a.y - b.y) > ROW_Y_TOLERANCE) {
            return b.y - a.y;
        }

        return a.x - b.x;
    });

    for (const item of sortedItems) {
        // Szukamy wiersza, którego współrzędna Y jest zbliżona.
        let row = rows.find(
            (existingRow) =>
                Math.abs(existingRow.y - item.y) <= ROW_Y_TOLERANCE
        );

        if (!row) {
            row = {
                y: item.y,
                items: [],
                text: '',
            };

            rows.push(row);
        }

        row.items.push(item);
    }

    // Sortujemy elementy w każdym wierszu od lewej do prawej.
    for (const row of rows) {
        row.items.sort((a, b) => a.x - b.x);

        row.text = row.items
            .map((item) => item.text)
            .filter((text) => text.trim() !== '')
            .join(' ');
    }

    // Ostatecznie sortujemy wiersze od góry strony do dołu.
    rows.sort((a, b) => b.y - a.y);

    return rows;
}
