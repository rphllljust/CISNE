export function formatDynamicFieldValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }

  if (typeof value === 'string') {
    return value.trim().length > 0 ? value : '-';
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.length > 0 ? value.map((item) => formatDynamicFieldValue(item)).join(', ') : '-';
  }

  try {
    return JSON.stringify(value);
  } catch {
    return '-';
  }
}
