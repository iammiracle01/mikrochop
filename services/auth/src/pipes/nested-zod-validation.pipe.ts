import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ZodType } from 'zod';


@Injectable()
export class NestedZodValidationPipe<T = any> implements PipeTransform {
  constructor(
    private readonly schema: ZodType<T>,
    private readonly field: string = 'data',
  ) {}

  transform(value: any) {
    if (!value || typeof value !== 'object' || !(this.field in value)) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors:  [{ path: this.field, message: `Missing "${this.field}" field in payload` }],
      });
    }

    const result = this.schema.safeParse(value[this.field]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        path:    issue.path.join('.'),
        message: issue.message,
      }));

      throw new BadRequestException({
        message: 'Validation failed',
        errors,
      });
    }

    return {
      ...value,
      [this.field]: result.data,
    };
  }
}