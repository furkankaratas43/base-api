import { Request, Response, NextFunction } from 'express';
import { ZodObject, ZodError } from 'zod';
import {responder} from "@/utils/response/responder";
import {Errors} from "@/utils/response/errors";

export const validate = (schema: ZodObject) =>
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const formattedErrors = error.issues.map((issue) => ({
                    field: issue.path[1].toString(),
                    message: issue.message
                }));
                throw Errors.validation(formattedErrors);
            }
            next(error);
        }
    };