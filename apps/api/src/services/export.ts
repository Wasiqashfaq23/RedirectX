import type { Response } from 'express';
import { csv } from '@scalelink/shared';
/** Cursor-based export with HTTP backpressure. Every authorized row is included. */
export async function streamExport<T extends { id: string }>(
  res: Response,
  filename: string,
  format: 'csv' | 'json',
  read: (cursor?: string) => Promise<T[]>,
) {
  res.attachment(filename).type(format === 'csv' ? 'text/csv' : 'application/json');
  let cursor: string | undefined;
  let first = true;
  async function write(value: string) {
    if (!res.write(value))
      await new Promise<void>((resolve, reject) => {
        const cleanup = () => {
          res.removeListener('drain', onDrain);
          res.removeListener('close', onClose);
        };
        const onDrain = () => {
          cleanup();
          resolve();
        };
        const onClose = () => {
          cleanup();
          reject(new Error('Export connection closed'));
        };
        res.once('drain', onDrain);
        res.once('close', onClose);
      });
  }
  if (format === 'json') await write('[');
  while (!res.destroyed) {
    const rows = await read(cursor);
    if (!rows.length) break;
    if (format === 'json') await write((first ? '' : ',') + rows.map((row) => JSON.stringify(row)).join(','));
    else {
      const encoded = csv(rows as unknown as Record<string, unknown>[]);
      await write((first ? '' : '\r\n') + (first ? encoded : encoded.slice(encoded.indexOf('\r\n') + 2)));
    }
    first = false;
    cursor = rows[rows.length - 1]!.id;
  }
  if (!res.destroyed) {
    if (format === 'json') await write(']');
    res.end();
  }
}
