import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const firstError = result.error.errors[0];
      res.status(422).json({
        error: firstError?.message ?? 'Validation failed',
        field: firstError?.path.join('.'),
        details: result.error.errors,
      });
      return;
    }
    req[source] = result.data;
    next();
  };
}

export function parseZodError(err: ZodError): { error: string; field?: string } {
  const first = err.errors[0];
  return {
    error: first?.message ?? 'Validation failed',
    field: first?.path.join('.'),
  };
}
