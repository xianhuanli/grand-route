import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { articles, sources, categories, breakingNews } from '../../db/schema';
import { desc, eq, inArray, sql, and, or, like } from 'drizzle-orm';

export const articleRouter = router({
    getTimeline: publicProcedure
        .input(z.object({
            limit: z.number().min(1).max(100).default(50),
            cursor: z.number().nullish(), // article ID as cursor
            categoryId: z.string().optional(),
        }))
        .query(async ({ input }) => {
            const { limit, cursor, categoryId } = input;

            const conditions = [eq(articles.isTranslated, true)];

            if (categoryId) {
                conditions.push(eq(articles.category, categoryId));
            }

            if (cursor) {
                conditions.push(sql`${articles.id} < ${cursor}`);
            }

            const items = await db
                .select({
                    id: articles.id,
                    title: sql<string>`COALESCE(${articles.titleZh}, ${articles.titleOriginal})`,
                    summary: sql<string>`COALESCE(${articles.summaryZh}, ${articles.summaryOriginal})`,
                    url: articles.url,
                    publishedAt: articles.publishedAt,
                    importance: articles.importance,
                    category: articles.category,
                    tags: articles.tags,
                    sourceName: sources.name,
                    sourceIcon: sources.iconUrl,
                })
                .from(articles)
                .leftJoin(sources, eq(articles.sourceId, sources.id))
                .where(and(...conditions))
                .orderBy(desc(articles.publishedAt))
                .limit(limit + 1);

            let nextCursor: typeof cursor | undefined = undefined;
            if (items.length > limit) {
                const nextItem = items.pop();
                nextCursor = nextItem!.id;
            }

            return {
                items,
                nextCursor,
            };
        }),

    getCategories: publicProcedure.query(async () => {
        return await db.select().from(categories).orderBy(categories.sortOrder);
    }),

    getBreakingNews: publicProcedure.query(async () => {
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

        return await db
            .select({
                id: articles.id,
                title: sql<string>`COALESCE(${articles.titleZh}, ${articles.titleOriginal})`,
                url: articles.url,
                publishedAt: articles.publishedAt,
                importance: articles.importance,
                tags: articles.tags,
                sourceName: sources.name,
            })
            .from(articles)
            .leftJoin(sources, eq(articles.sourceId, sources.id))
            .where(
                and(
                    eq(articles.isTranslated, true),
                    sql`${articles.publishedAt} > ${twentyFourHoursAgo}`,
                    inArray(articles.importance, ['breaking', 'urgent'])
                )
            )
            .orderBy(
                sql`CASE
                    WHEN ${articles.importance} = 'breaking' THEN 1
                    WHEN ${articles.importance} = 'urgent' THEN 2
                    ELSE 3
                END`,
                desc(articles.publishedAt)
            )
            .limit(20);
    }),

    search: publicProcedure
        .input(z.object({
            query: z.string().min(1),
            limit: z.number().min(1).max(50).default(20),
            cursor: z.number().nullish(),
        }))
        .query(async ({ input }) => {
            const { query, limit, cursor } = input;
            const searchPattern = `%${query}%`;

            const conditions = [
                eq(articles.isTranslated, true),
                or(
                    like(articles.titleZh, searchPattern),
                    like(articles.titleOriginal, searchPattern),
                    like(articles.summaryZh, searchPattern),
                    like(articles.summaryOriginal, searchPattern)
                )
            ];

            if (cursor) {
                conditions.push(sql`${articles.id} < ${cursor}`);
            }

            const items = await db
                .select({
                    id: articles.id,
                    title: sql<string>`COALESCE(${articles.titleZh}, ${articles.titleOriginal})`,
                    summary: sql<string>`COALESCE(${articles.summaryZh}, ${articles.summaryOriginal})`,
                    url: articles.url,
                    publishedAt: articles.publishedAt,
                    importance: articles.importance,
                    category: articles.category,
                    tags: articles.tags,
                    sourceName: sources.name,
                    sourceIcon: sources.iconUrl,
                })
                .from(articles)
                .leftJoin(sources, eq(articles.sourceId, sources.id))
                .where(and(...conditions))
                .orderBy(desc(articles.publishedAt))
                .limit(limit + 1);

            let nextCursor: typeof cursor | undefined = undefined;
            if (items.length > limit) {
                const nextItem = items.pop();
                nextCursor = nextItem!.id;
            }

            return {
                items,
                nextCursor,
            };
        }),
});
