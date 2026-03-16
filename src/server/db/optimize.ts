import { sql } from 'drizzle-orm';
import { pathToFileURL } from 'url';

import { db } from './index';

const statements = [
    {
        name: 'Enable pg_trgm extension',
        sql: `CREATE EXTENSION IF NOT EXISTS pg_trgm`,
    },
    {
        name: 'Article ready timeline index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS articles_ready_timeline_sort_idx
            ON articles ((COALESCE(published_at, created_at)) DESC, id DESC)
            WHERE is_analyzed = true
        `,
    },
    {
        name: 'Article cluster source index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS articles_story_cluster_source_idx
            ON articles (story_cluster_id, source_id)
            WHERE story_cluster_id IS NOT NULL
        `,
    },
    {
        name: 'Cluster timeline index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS story_clusters_timeline_sort_idx
            ON story_clusters ((COALESCE(latest_published_at, created_at)) DESC, id DESC)
        `,
    },
    {
        name: 'Cluster category timeline index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS story_clusters_category_timeline_sort_idx
            ON story_clusters (category, (COALESCE(latest_published_at, created_at)) DESC, id DESC)
        `,
    },
    {
        name: 'Cluster breaking index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS story_clusters_breaking_sort_idx
            ON story_clusters (importance, (COALESCE(latest_published_at, created_at)) DESC, id DESC)
            WHERE importance IN ('breaking', 'urgent')
        `,
    },
    {
        name: 'Cluster topic label trigram index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS story_clusters_topic_label_trgm_idx
            ON story_clusters USING GIN (topic_label gin_trgm_ops)
        `,
    },
    {
        name: 'Article title zh trigram index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS articles_ready_title_zh_trgm_idx
            ON articles USING GIN (title_zh gin_trgm_ops)
            WHERE is_analyzed = true AND title_zh IS NOT NULL
        `,
    },
    {
        name: 'Article title original trigram index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS articles_ready_title_original_trgm_idx
            ON articles USING GIN (title_original gin_trgm_ops)
            WHERE is_analyzed = true AND title_original IS NOT NULL
        `,
    },
    {
        name: 'Article summary zh trigram index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS articles_ready_summary_zh_trgm_idx
            ON articles USING GIN (summary_zh gin_trgm_ops)
            WHERE is_analyzed = true AND summary_zh IS NOT NULL
        `,
    },
    {
        name: 'Article summary original trigram index',
        sql: `
            CREATE INDEX CONCURRENTLY IF NOT EXISTS articles_ready_summary_original_trgm_idx
            ON articles USING GIN (summary_original gin_trgm_ops)
            WHERE is_analyzed = true AND summary_original IS NOT NULL
        `,
    },
];

export async function optimizeDatabase() {
    console.log('⚙️  Applying Grand Route database optimizations...');

    for (const statement of statements) {
        console.log(`→ ${statement.name}`);
        await db.execute(sql.raw(statement.sql));
    }

    console.log('✅ Database optimizations completed.');
}

function isMainModule(metaUrl: string) {
    if (!process.argv[1]) {
        return false;
    }

    return pathToFileURL(process.argv[1]).href === metaUrl;
}

if (isMainModule(import.meta.url)) {
    optimizeDatabase().then(() => process.exit(0)).catch((error) => {
        console.error('❌ Failed to optimize database:', error);
        process.exit(1);
    });
}
