/**
 * Remove undefined, null, and empty string values from query parameters
 * Prevents "uuid is expected" validation errors on optional UUID fields
 */
export function cleanParams<T extends Record<string, any>>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([_, value]) => value !== undefined && value !== null && value !== '')
  ) as Partial<T>;
}
