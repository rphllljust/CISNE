import { join, resolve } from 'path';

const DEFAULT_UPLOADS_ROOT = join(process.cwd(), 'uploads');

export function getUploadsRoot(): string {
  const configuredRoot = process.env.UPLOADS_ROOT?.trim();
  return resolve(configuredRoot && configuredRoot.length > 0 ? configuredRoot : DEFAULT_UPLOADS_ROOT);
}
