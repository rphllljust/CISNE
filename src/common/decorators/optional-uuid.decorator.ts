import { Transform } from 'class-transformer';
import { IsOptional, IsUUID } from 'class-validator';

/**
 * Decorator for optional UUID fields that accepts empty strings as undefined
 * Prevents "uuid is expected" validation errors
 */
export function OptionalUUID() {
  return function (target: any, propertyKey: string) {
    IsOptional()(target, propertyKey);
    Transform(({ value }) => {
      if (value === '' || value === null || value === undefined) {
        return undefined;
      }
      return value;
    })(target, propertyKey);
    IsUUID('4', { message: `${propertyKey} must be a valid UUID` })(target, propertyKey);
  };
}

// Alternative: Class-based approach for better type inference
export class OptionalUUIDDecorator {
  static apply() {
    return [
      IsOptional(),
      Transform(({ value }) => (value === '' || value === null ? undefined : value)),
      IsUUID('4')
    ];
  }
}
