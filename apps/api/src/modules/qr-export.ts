import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { db } from '@scalelink/database';
import { authenticate, workspace } from '../middleware/auth.js';
import { asyncRoute, AppError } from '../lib/core.js';
export const qrExport = Router();
qrExport.use(authenticate, workspace);
qrExport.post(
  '/qr-codes/:id/pdf',
  asyncRoute(async (req, res) => {
    const qr = await db.qRCode.findFirst({
      where: { id: req.params.id, link: { workspaceId: req.workspaceId } },
    });
    if (!qr) throw new AppError(404, 'NOT_FOUND', 'QR code not found');
    const { image } = z
      .object({
        image: z
          .string()
          .max(900000)
          .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/),
      })
      .parse(req.body);
    const buffer = Buffer.from(image.split(',')[1]!, 'base64');
    if (
      buffer.length < 24 ||
      buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      buffer.readUInt32BE(16) > 2304 ||
      buffer.readUInt32BE(20) > 2304
    )
      throw new AppError(422, 'INVALID_IMAGE', 'Invalid or oversized PNG');
    const doc = new PDFDocument({ size: 'A4' });
    res.attachment('qr-code.pdf').type('application/pdf');
    doc.pipe(res);
    doc.fontSize(22).text(qr.title, { align: 'center' });
    doc.image(buffer, { fit: [400, 400], align: 'center' });
    const config = qr.configuration as { cta?: string; frame?: boolean };
    if (config.frame && config.cta) doc.moveDown().fontSize(14).text(config.cta, { align: 'center' });
    doc.end();
  }),
);
