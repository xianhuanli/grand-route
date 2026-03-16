import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '../../db';
import { articles, categories, sources } from '../../db/schema';
import { getSchedulerStatus, pauseScheduler, resumeScheduler } from '../../runtime/scheduler-control';
import { publicProcedure, router } from '../trpc';

export const adminRouter = router({
  verifyPassword: publicProcedure
    .input(z.object({ password: z.string() }))
    .mutation(async ({ input }) => {
      const correctPassword = process.env.ADMIN_PASSWORD || 'admin123';
      return { success: input.password === correctPassword };
    }),

  getSources: publicProcedure.query(async () => {
    return db
      .select()
      .from(sources)
      .orderBy(sources.category, desc(sources.createdAt));
  }),

  addSource: publicProcedure
    .input(z.object({
      name: z.string(),
      nameEn: z.string().optional(),
      rssUrl: z.string().url(),
      language: z.string(),
      category: z.string(),
      priority: z.enum(['P0', 'P1', 'P2', 'P3']),
      pollInterval: z.number().default(900),
      sourceType: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const [newSource] = await db
        .insert(sources)
        .values({
          ...input,
          isActive: true,
        })
        .returning();

      return newSource;
    }),

  deleteSource: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.delete(sources).where(eq(sources.id, input.id));
      return { success: true };
    }),

  updateSource: publicProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().optional(),
      nameEn: z.string().optional(),
      rssUrl: z.string().url().optional(),
      language: z.string().optional(),
      category: z.string().optional(),
      priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
      pollInterval: z.number().optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.update(sources).set(data).where(eq(sources.id, id));
      return { success: true };
    }),

  toggleSource: publicProcedure
    .input(z.object({
      id: z.number(),
      isActive: z.boolean(),
    }))
    .mutation(async ({ input }) => {
      await db
        .update(sources)
        .set({ isActive: input.isActive })
        .where(eq(sources.id, input.id));
      return { success: true };
    }),

  getCategories: publicProcedure.query(async () => {
    return db.select().from(categories).orderBy(categories.sortOrder);
  }),

  addCategory: publicProcedure
    .input(z.object({
      name: z.string(),
      slug: z.string(),
      icon: z.string(),
      color: z.string(),
      sortOrder: z.number(),
    }))
    .mutation(async ({ input }) => {
      const [newCategory] = await db
        .insert(categories)
        .values(input)
        .returning();
      return newCategory;
    }),

  updateCategory: publicProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().optional(),
      slug: z.string().optional(),
      icon: z.string().optional(),
      color: z.string().optional(),
      sortOrder: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.update(categories).set(data).where(eq(categories.id, id));
      return { success: true };
    }),

  deleteCategory: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.delete(categories).where(eq(categories.id, input.id));
      return { success: true };
    }),

  getStats: publicProcedure.query(async () => {
    const [totalSources] = await db
      .select({ count: db.$count(sources) })
      .from(sources);

    const [activeSources] = await db
      .select({ count: db.$count(sources) })
      .from(sources)
      .where(eq(sources.isActive, true));

    const [totalCategories] = await db
      .select({ count: db.$count(categories) })
      .from(categories);

    const [analyzedArticles] = await db
      .select({ count: db.$count(articles) })
      .from(articles)
      .where(eq(articles.isAnalyzed, true));

    return {
      totalSources: totalSources?.count || 0,
      activeSources: activeSources?.count || 0,
      totalCategories: totalCategories?.count || 0,
      analyzedArticles: analyzedArticles?.count || 0,
    };
  }),

  getWorkerStatus: publicProcedure.query(async () => {
    return getSchedulerStatus();
  }),

  startWorker: publicProcedure.mutation(async () => {
    return resumeScheduler();
  }),

  pauseWorker: publicProcedure.mutation(async () => {
    return pauseScheduler();
  }),
});
