import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '../../db';
import { articles, categories, sources, storyClusters } from '../../db/schema';
import { publicProcedure, router } from '../trpc';

const cursorSchema = z.object({
  sortAt: z.date(),
  id: z.number().int().positive(),
});

type DbTimestamp = Date | string | null | undefined;

function normalizeUtcTimestamp(value: DbTimestamp) {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(normalized);
  return new Date(hasTimezone ? normalized : `${normalized}Z`);
}

function clusterSortAt() {
  return sql<Date>`COALESCE(${storyClusters.latestPublishedAt}, ${storyClusters.createdAt})`;
}

function articleSortAt() {
  return sql<Date>`COALESCE(${articles.publishedAt}, ${articles.createdAt})`;
}

function buildClusterCursorCondition(cursor: z.infer<typeof cursorSchema>) {
  const sortAt = clusterSortAt();
  return sql`(
    ${sortAt} < ${cursor.sortAt}
    OR (${sortAt} = ${cursor.sortAt} AND ${storyClusters.id} < ${cursor.id})
  )`;
}

export const articleRouter = router({
  getTimeline: publicProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(50),
      cursor: cursorSchema.nullish(),
      categoryId: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const { limit, cursor, categoryId } = input;
      const sortAt = clusterSortAt();
      const conditions = [eq(articles.isAnalyzed, true)];

      if (categoryId) {
        conditions.push(eq(storyClusters.category, categoryId));
      }

      if (cursor) {
        conditions.push(buildClusterCursorCondition(cursor));
      }

      const rows = await db
        .select({
          id: storyClusters.id,
          title: storyClusters.topicLabel,
          summary: sql<string>`COALESCE(${articles.summaryZh}, ${articles.summaryOriginal}, '')`,
          url: articles.url,
          publishedAt: sortAt,
          importance: storyClusters.importance,
          category: storyClusters.category,
          tags: articles.tags,
          sourceName: sources.name,
          sourceIcon: sources.iconUrl,
          articleCount: storyClusters.articleCount,
          sourceCount: storyClusters.sourceCount,
          sortAt,
        })
        .from(storyClusters)
        .leftJoin(articles, eq(storyClusters.representativeArticleId, articles.id))
        .leftJoin(sources, eq(articles.sourceId, sources.id))
        .where(and(...conditions))
        .orderBy(sql`${sortAt} DESC`, desc(storyClusters.id))
        .limit(limit + 1);

      let nextCursor: z.infer<typeof cursorSchema> | undefined;
      if (rows.length > limit) {
        const nextRow = rows.pop();
        nextCursor = {
          sortAt: normalizeUtcTimestamp(nextRow?.sortAt) ?? new Date(),
          id: nextRow!.id,
        };
      }

      const items = rows.map((row) => {
        const { sortAt: _sortAt, publishedAt, ...item } = row;
        void _sortAt;
        return {
          ...item,
          publishedAt: normalizeUtcTimestamp(publishedAt),
        };
      });

      return {
        items,
        nextCursor,
      };
    }),

  getCategories: publicProcedure.query(async () => {
    return db.select().from(categories).orderBy(categories.sortOrder);
  }),

  getBreakingNews: publicProcedure.query(async () => {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const sortAt = clusterSortAt();
    const priorityScore = sql<number>`(
      CASE
        WHEN ${storyClusters.importance} = 'breaking' THEN 120
        WHEN ${storyClusters.importance} = 'urgent' THEN 90
        ELSE 60
      END
      + LEAST(COALESCE(${storyClusters.sourceCount}, 1), 8) * 6
      + LEAST(COALESCE(${storyClusters.articleCount}, 1), 10) * 3
      + GREATEST(0, 24 - EXTRACT(EPOCH FROM (NOW() - ${sortAt})) / 3600)
    )`;

    const rows = await db
      .select({
        id: storyClusters.id,
        title: storyClusters.topicLabel,
        summary: sql<string>`COALESCE(${articles.summaryZh}, ${articles.summaryOriginal}, '')`,
        url: articles.url,
        publishedAt: sortAt,
        importance: storyClusters.importance,
        category: storyClusters.category,
        tags: articles.tags,
        sourceName: sources.name,
        articleCount: storyClusters.articleCount,
        sourceCount: storyClusters.sourceCount,
        priorityScore,
      })
      .from(storyClusters)
      .leftJoin(articles, eq(storyClusters.representativeArticleId, articles.id))
      .leftJoin(sources, eq(articles.sourceId, sources.id))
      .where(
        and(
          eq(articles.isAnalyzed, true),
          sql`${sortAt} > ${twentyFourHoursAgo}`
        )
      )
      .orderBy(desc(priorityScore), sql`${sortAt} DESC`, desc(storyClusters.id))
      .limit(20);

    return rows.map((row) => ({
      ...row,
      publishedAt: normalizeUtcTimestamp(row.publishedAt),
    }));
  }),

  getClusterArticles: publicProcedure
    .input(z.object({
      clusterId: z.number().int().positive(),
    }))
    .query(async ({ input }) => {
      const sortAt = articleSortAt();

      const rows = await db
        .select({
          id: articles.id,
          title: sql<string>`COALESCE(${articles.titleZh}, ${articles.titleOriginal}, '未命名文章')`,
          summary: sql<string>`COALESCE(${articles.summaryZh}, ${articles.summaryOriginal}, '')`,
          url: articles.url,
          publishedAt: sortAt,
          importance: articles.importance,
          sourceName: sources.name,
          sourceIcon: sources.iconUrl,
          tags: articles.tags,
        })
        .from(articles)
        .leftJoin(sources, eq(articles.sourceId, sources.id))
        .where(
          and(
            eq(articles.storyClusterId, input.clusterId),
            eq(articles.isAnalyzed, true)
          )
        )
        .orderBy(sql`${sortAt} DESC`, desc(articles.id));

      return rows.map((row) => ({
        ...row,
        publishedAt: normalizeUtcTimestamp(row.publishedAt),
      }));
    }),

  search: publicProcedure
    .input(z.object({
      query: z.string().min(1),
      limit: z.number().min(1).max(50).default(20),
      cursor: cursorSchema.nullish(),
    }))
    .query(async ({ input }) => {
      const { limit, cursor } = input;
      const normalizedQuery = input.query.trim();

      if (!normalizedQuery) {
        return {
          items: [],
          nextCursor: undefined,
        };
      }

      const sortAt = clusterSortAt();
      const searchPattern = `%${normalizedQuery}%`;
      const conditions = [
        eq(articles.isAnalyzed, true),
        or(
          ilike(storyClusters.topicLabel, searchPattern),
          ilike(articles.titleZh, searchPattern),
          ilike(articles.titleOriginal, searchPattern),
          ilike(articles.summaryZh, searchPattern),
          ilike(articles.summaryOriginal, searchPattern),
          sql`array_to_string(COALESCE(${articles.tags}, ARRAY[]::text[]), ' ') ILIKE ${searchPattern}`
        ),
      ];

      if (cursor) {
        conditions.push(buildClusterCursorCondition(cursor));
      }

      const rows = await db
        .select({
          id: storyClusters.id,
          title: storyClusters.topicLabel,
          summary: sql<string>`COALESCE(${articles.summaryZh}, ${articles.summaryOriginal}, '')`,
          url: articles.url,
          publishedAt: sortAt,
          importance: storyClusters.importance,
          category: storyClusters.category,
          tags: articles.tags,
          sourceName: sources.name,
          sourceIcon: sources.iconUrl,
          articleCount: storyClusters.articleCount,
          sourceCount: storyClusters.sourceCount,
          sortAt,
        })
        .from(storyClusters)
        .leftJoin(articles, eq(storyClusters.representativeArticleId, articles.id))
        .leftJoin(sources, eq(articles.sourceId, sources.id))
        .where(and(...conditions))
        .orderBy(sql`${sortAt} DESC`, desc(storyClusters.id))
        .limit(limit + 1);

      let nextCursor: z.infer<typeof cursorSchema> | undefined;
      if (rows.length > limit) {
        const nextRow = rows.pop();
        nextCursor = {
          sortAt: normalizeUtcTimestamp(nextRow?.sortAt) ?? new Date(),
          id: nextRow!.id,
        };
      }

      const items = rows.map((row) => {
        const { sortAt: _sortAt, publishedAt, ...item } = row;
        void _sortAt;
        return {
          ...item,
          publishedAt: normalizeUtcTimestamp(publishedAt),
        };
      });

      return {
        items,
        nextCursor,
      };
    }),
});
