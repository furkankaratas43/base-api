import { Request, Response, NextFunction } from 'express';
import { ZodObject, ZodError } from 'zod';
import {responder} from "@/utils/response/responder";
import {Errors} from "@/utils/response/errors";

export const validate = (schema: ZodObject) =>
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const parsed = await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            // Şemada tanımlı olmayan alanlar atılır (mass assignment koruması)
            if (parsed && typeof parsed === 'object' && 'body' in parsed) {
                req.body = (parsed as { body: unknown }).body;
            }
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const formattedErrors = error.issues.map((issue) => ({
                    field: issue.path.slice(1).join('.') || String(issue.path[0] ?? ''),
                    message: issue.message
                }));
                throw Errors.validation(formattedErrors);
            }
            next(error);
        }
    };