
import type { FastifyPluginAsync } from 'fastify';
import { extractText } from '../services/pdf/extractText.js';
import { groupTextByRows } from '../services/pdf/groupTextByRows.js';
import { parseDriverSchedule } from '../services/pdf/parsers/driverScheduleParser.js';

const pdfRoutes: FastifyPluginAsync = async (app) => {
    app.post('/upload', async (request, reply) => {
        try {
            const file = await request.file();

            if (!file) {
                return reply.code(400).send({
                    error: 'Nie przesłano pliku.',
                });
            }

            if (file.mimetype !== 'application/pdf') {
                return reply.code(400).send({
                    error: 'Przesłany plik nie jest plikiem PDF.',
                });
            }

            const buffer = await file.toBuffer();

            const result = await extractText(buffer);

            const parsedSchedule = parseDriverSchedule(
                result.pages,
                result.fullText,
            );

            const groupedPages = result.pages.map((page) => ({
                pageNumber: page.pageNumber,
                rows: groupTextByRows(page),
            }));

            return {
                status: 'ok',
                filename: file.filename,
                pageCount: result.pages.length,
                fullText: result.fullText,
                pages: //result.pages,
                //groupedPages,
                parsedSchedule,
            };
        } catch (error) {
            request.log.error(error);

            return reply.code(500).send({
                error: 'Nie udało się odczytać pliku PDF.',
            });
        }
    });
};

export default pdfRoutes;
