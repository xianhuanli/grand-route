import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq } from 'drizzle-orm';
import { breakingNews, articles } from './schema';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle({ client: sql });

async function main() {
    console.log('Adding test breaking news...');

    // 获取一篇已翻译的文章
    const article = await db.select().from(articles).where(eq(articles.isAnalyzed, true)).limit(1);

    if (article.length === 0) {
        console.log('No translated articles found. Please wait for translation to complete.');
        return;
    }

    // 添加测试突发新闻
    await db.insert(breakingNews).values({
        articleId: article[0].id,
        headline: '🚀 测试突发：OpenAI 发布 GPT-5，性能提升 10 倍',
        isActive: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24小时后过期
    });

    console.log('✅ Test breaking news added!');
    console.log('Refresh your browser to see the breaking news ticker.');
}

main().catch(console.error);
