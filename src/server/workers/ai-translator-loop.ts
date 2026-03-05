#!/usr/bin/env tsx
/**
 * AI 翻译 Worker 循环驱动脚本
 * 持续调用 processUntranslatedArticles 直到所有存量处理完毕
 */
import { db } from '../db';
import { articles } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import { processUntranslatedArticles } from './ai-translator';

dotenv.config({ path: '.env.local' });

async function getPendingCount() {
    const res = await db.select({ count: sql<number>`count(*)` }).from(articles).where(eq(articles.isTranslated, false));
    return Number(res[0]?.count ?? 0);
}

async function runLoop() {
    console.log('🚀 Starting AI Translator Loop...');
    let round = 0;

    while (true) {
        const pending = await getPendingCount();
        console.log(`\n[Round ${++round}] Pending: ${pending} articles`);

        if (pending === 0) {
            console.log('✅ All articles processed! Exiting.');
            break;
        }

        await processUntranslatedArticles();

        // 每轮结束后等待 10 秒避免触发每分钟限流上限
        console.log('⏳ Waiting 10s before next round...');
        await new Promise(r => setTimeout(r, 10000));
    }
    process.exit(0);
}

runLoop().catch(err => {
    console.error('Fatal error in loop:', err);
    process.exit(1);
});
