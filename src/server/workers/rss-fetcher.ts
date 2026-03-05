import Parser from 'rss-parser';
import { db } from '../db';
import { articles, sources } from '../db/schema';
import { eq } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config({ path: '.env.local' });

const parser = new Parser({
    customFields: {
        item: ['content:encoded', 'creator', 'author'],
    },
    timeout: 10000, // 10s timeout
});

function generateGuid(url: string, title?: string) {
    return crypto.createHash('md5').update(`${url}-${title || ''}`).digest('hex');
}

export async function runFetcher() {
    console.log(`[${new Date().toISOString()}] Starting RSS Fetcher Worker...`);
    let totalNew = 0;

    try {
        const activeSources = await db.select().from(sources).where(eq(sources.isActive, true));
        console.log(`Found ${activeSources.length} active sources to fetch.`);

        // 这里由于是测试环境先用同步/串行，生产环境可用 Promise.all 并发或队列
        for (const source of activeSources) {
            console.log(`Fetching [${source.name}] from ${source.rssUrl}...`);
            try {
                const feed = await parser.parseURL(source.rssUrl);
                let newCount = 0;

                const CUTOFF_DATE = new Date('2026-03-01T00:00:00.000Z');

                for (const item of feed.items) {
                    if (!item.link) continue;

                    // 只保留 2026-03-01 之后发布的内容
                    const publishedAt = item.isoDate ? new Date(item.isoDate) : new Date();
                    if (publishedAt < CUTOFF_DATE) continue;

                    const guid = item.guid || generateGuid(item.link, item.title);

                    // 使用 ON CONFLICT DO NOTHING 去重
                    const result = await db.insert(articles).values({
                        sourceId: source.id,
                        guid: guid.substring(0, 500),
                        url: item.link,
                        titleOriginal: item.title || 'Untitled',
                        summaryOriginal: item.contentSnippet || item.content || '',
                        contentOriginal: item['content:encoded'] || item.content || '',
                        language: source.language, // 继承信源的语言
                        category: source.category, // 预先填充信源级别的默认赛道分类
                        author: item.creator || item.author || '',
                        publishedAt,
                        importance: 'normal',
                        isTranslated: source.language === 'zh', // 中文信源不需要翻译，直接标记完成
                    }).onConflictDoNothing({ target: articles.guid });

                    if (result.rowCount && result.rowCount > 0) {
                        newCount++;
                        totalNew++;
                    }
                }
                console.log(`✅ [${source.name}] fetched. Inserted ${newCount} new articles.`);
            } catch (err) {
                console.error(`❌ Error fetching [${source.name}]:`, err instanceof Error ? err.message : err);
            }
        }
    } catch (error) {
        console.error('Fatal error in fetcher:', error);
    }

    console.log(`[${new Date().toISOString()}] RSS Fetcher Worker finished. Total new articles: ${totalNew}`);
}

// 允许直接执行文件
if (require.main === module) {
    runFetcher().then(() => process.exit(0)).catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
