import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { sources, categories } from '../../db/schema';
import { desc, eq } from 'drizzle-orm';

export const adminRouter = router({
    // 验证密码
    verifyPassword: publicProcedure
        .input(z.object({ password: z.string() }))
        .mutation(async ({ input }) => {
            const correctPassword = process.env.ADMIN_PASSWORD || 'admin123';
            return { success: input.password === correctPassword };
        }),

    // 获取所有信源（按分类分组）
    getSources: publicProcedure.query(async () => {
        return await db
            .select()
            .from(sources)
            .orderBy(sources.category, desc(sources.createdAt));
    }),

    // 添加信源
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

    // 删除信源
    deleteSource: publicProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input }) => {
            await db.delete(sources).where(eq(sources.id, input.id));
            return { success: true };
        }),

    // 更新信源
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

    // 启用/禁用信源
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

    // 获取所有分类
    getCategories: publicProcedure.query(async () => {
        return await db.select().from(categories).orderBy(categories.sortOrder);
    }),

    // 添加分类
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

    // 更新分类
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

    // 删除分类
    deleteCategory: publicProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input }) => {
            await db.delete(categories).where(eq(categories.id, input.id));
            return { success: true };
        }),

    // 获取统计数据
    getStats: publicProcedure.query(async () => {
        const [totalSources] = await db
            .select({ count: db.$count(sources) })
            .from(sources);

        const [activeSources] = await db
            .select({ count: db.$count(sources) })
            .from(sources)
            .where(eq(sources.isActive, true));

        return {
            totalSources: totalSources?.count || 0,
            activeSources: activeSources?.count || 0,
        };
    }),
});

