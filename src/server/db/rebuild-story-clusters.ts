import { asc, eq, sql } from 'drizzle-orm';
import { pathToFileURL } from 'url';

import { db } from './index';
import { articles } from './schema';
import { assignArticleToCluster } from '../workers/topic-clustering';

const setupStatements = [
    {
        name: 'Add topic_key column',
        sql: `ALTER TABLE articles ADD COLUMN IF NOT EXISTS topic_key VARCHAR(200)`,
    },
    {
        name: 'Add story_cluster_id column',
        sql: `ALTER TABLE articles ADD COLUMN IF NOT EXISTS story_cluster_id INTEGER`,
    },
    {
        name: 'Create story_clusters table',
        sql: `
            CREATE TABLE IF NOT EXISTS story_clusters (
                id SERIAL PRIMARY KEY,
                topic_label TEXT NOT NULL,
                topic_tokens TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
                category VARCHAR(50),
                importance VARCHAR(10) DEFAULT 'normal',
                representative_article_id INTEGER,
                latest_published_at TIMESTAMP,
                article_count INTEGER DEFAULT 1,
                source_count INTEGER DEFAULT 1,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        `,
    },
];

export async function rebuildStoryClusters() {
    console.log('🧩 Rebuilding story clusters...');

    for (const statement of setupStatements) {
        console.log(`→ ${statement.name}`);
        await db.execute(sql.raw(statement.sql));
    }

    console.log('→ Reset existing cluster links');
    await db.execute(sql.raw(`UPDATE articles SET story_cluster_id = NULL, topic_key = NULL`));
    await db.execute(sql.raw(`TRUNCATE TABLE story_clusters RESTART IDENTITY`));

    const readyArticles = await db
        .select({
            id: articles.id,
            sourceId: articles.sourceId,
            category: articles.category,
            importance: articles.importance,
            publishedAt: articles.publishedAt,
            titleZh: articles.titleZh,
            titleOriginal: articles.titleOriginal,
            tags: articles.tags,
        })
        .from(articles)
        .where(eq(articles.isAnalyzed, true))
        .orderBy(sql`${articles.publishedAt} ASC NULLS LAST`, asc(articles.id));

    console.log(`→ Clustering ${readyArticles.length} analyzed articles`);

    for (const article of readyArticles) {
        await assignArticleToCluster({
            articleId: article.id,
            sourceId: article.sourceId,
            category: article.category,
            importance: (article.importance as 'breaking' | 'urgent' | 'normal') || 'normal',
            publishedAt: article.publishedAt,
            title: article.titleZh || article.titleOriginal || '未命名事件',
            tags: article.tags ?? [],
        });
    }

    console.log('✅ Story clusters rebuilt.');
}

function isMainModule(metaUrl: string) {
    if (!process.argv[1]) {
        return false;
    }

    return pathToFileURL(process.argv[1]).href === metaUrl;
}

if (isMainModule(import.meta.url)) {
    rebuildStoryClusters().then(() => process.exit(0)).catch((error) => {
        console.error('❌ Failed to rebuild story clusters:', error);
        process.exit(1);
    });
}
