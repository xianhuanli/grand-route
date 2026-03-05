import { initTRPC } from '@trpc/server';
import superjson from 'superjson'; // We will install this
import { ZodError } from 'zod';

export const trpc = initTRPC.create({
    transformer: superjson,
    errorFormatter({ shape, error }) {
        return {
            ...shape,
            data: {
                ...shape.data,
                zodError:
                    error.cause instanceof ZodError ? error.cause.flatten() : null,
            },
        };
    },
});

export const router = trpc.router;
export const publicProcedure = trpc.procedure;
