import { router } from './trpc';
import { articleRouter } from './routers/article';
import { adminRouter } from './routers/admin';

export const appRouter = router({
    article: articleRouter,
    admin: adminRouter,
});

export type AppRouter = typeof appRouter;
