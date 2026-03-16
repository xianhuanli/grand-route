import { sql } from 'drizzle-orm';
import { pathToFileURL } from 'url';

import { db } from './index';

const statements = [
    {
        name: 'Add is_analyzed column',
        sql: `ALTER TABLE articles ADD COLUMN IF NOT EXISTS is_analyzed BOOLEAN DEFAULT false`,
    },
    {
        name: 'Add analyzed_at column',
        sql: `ALTER TABLE articles ADD COLUMN IF NOT EXISTS analyzed_at TIMESTAMP`,
    },
    {
        name: 'Backfill analyzed state for previously processed articles',
        sql: `
            UPDATE articles
            SET
                is_analyzed = true,
                analyzed_at = COALESCE(analyzed_at, translated_at, created_at)
            WHERE COALESCE(is_analyzed, false) = false
              AND (
                  translated_at IS NOT NULL
                  OR COALESCE(summary_zh, '') <> ''
                  OR (tags IS NOT NULL AND array_length(tags, 1) > 0)
              )
        `,
    },
];

export async function migrateProcessingState() {
    console.log('🔄 Migrating article processing state...');

    for (const statement of statements) {
        console.log(`→ ${statement.name}`);
        await db.execute(sql.raw(statement.sql));
    }

    console.log('✅ Article processing state migration completed.');
}

function isMainModule(metaUrl: string) {
    if (!process.argv[1]) {
        return false;
    }

    return pathToFileURL(process.argv[1]).href === metaUrl;
}

if (isMainModule(import.meta.url)) {
    migrateProcessingState().then(() => process.exit(0)).catch((error) => {
        console.error('❌ Failed to migrate processing state:', error);
        process.exit(1);
    });
}
