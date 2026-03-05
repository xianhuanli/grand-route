import OpenAI from 'openai';
import { db } from '../db';
import { articles, sources } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const apiKey = process.env.KIMI_API_KEY;
if (!apiKey) {
    console.error('Fatal: KIMI_API_KEY environment variable is missing.');
    process.exit(1);
}

const client = new OpenAI({
    apiKey,
    baseURL: 'https://api.moonshot.cn/v1',
});

const MODEL = 'moonshot-v1-8k';

interface TranslationResult {
    title_zh: string;
    summary_zh: string;
    category: string;
    tags: string[];
    importance: 'breaking' | 'urgent' | 'normal';
}

export async function processUntranslatedArticles() {
    console.log(`[${new Date().toISOString()}] Starting AI Translator Worker (Kimi)...`);

    try {
        const pendingArticles = await db
            .select({
                id: articles.id,
                titleOriginal: articles.titleOriginal,
                summaryOriginal: articles.summaryOriginal,
                contentOriginal: articles.contentOriginal,
                language: articles.language,
                sourceName: sources.name
            })
            .from(articles)
            .innerJoin(sources, eq(articles.sourceId, sources.id))
            .where(eq(articles.isTranslated, false))
            .orderBy(sql`${articles.publishedAt} DESC`)
            .limit(10);

        console.log(`Found ${pendingArticles.length} articles waiting for processing.`);

        for (const article of pendingArticles) {
            console.log(`Processing article ID: ${article.id} from [${article.sourceName}]...`);

            const isZh = article.language === 'zh';
            const translationInstruction = isZh
                ? `1. 这是中文原文，请提炼一个更具传播力且醒目的中文标题（title_zh）。`
                : `1. 这是一个非中文原文，请给出准确且符合中文阅读习惯的翻译标题（title_zh）。`;

            const prompt = `你是一个专业的科技新闻分类与内容处理助手。请仔细阅读下面的原文，完成以下任务：
${translationInstruction}
2. 写一段2-3句话的精要中文摘要，保留核心信息，去除冗余和营销话术（summary_zh）。
3. 选择最合适的赛道分类名称（category）。必须严格从以下分类中选取一个，如无明确所属或无法判断，选"其他"：AI, 芯片, 机器人, 航天, 顶刊科研, 学术话题, 生物医学, 其他。
4. 提取1到3个关键词作为标签（tags）。
5. 评估其重要性（importance），从以下三个评级选一个："breaking"(突发重大事件), "urgent"(非常重要), "normal"(普通资讯)。

原文语言：${article.language || '未知'}
原文标题：${article.titleOriginal || '无标题'}
原文内容/摘要：${(article.summaryOriginal || article.contentOriginal || '').substring(0, 2000)}
信源媒体：${article.sourceName}

请严格以JSON格式输出，不要包含任何Markdown标记：
{"title_zh":"标题","summary_zh":"摘要","category":"分类","tags":["标签1","标签2"],"importance":"normal"}`;

            try {
                const completion = await client.chat.completions.create({
                    model: MODEL,
                    messages: [{ role: 'user', content: prompt }],
                    temperature: 0.3,
                });

                const text = completion.choices[0]?.message?.content || '';
                const cleanText = text.replace(/```json/gi, '').replace(/```/g, '').trim();
                const parsed: TranslationResult = JSON.parse(cleanText);

                await db.update(articles)
                    .set({
                        titleZh: parsed.title_zh,
                        summaryZh: parsed.summary_zh,
                        category: parsed.category,
                        tags: parsed.tags,
                        importance: parsed.importance,
                        isTranslated: true,
                        translatedAt: new Date(),
                        translationError: null
                    })
                    .where(eq(articles.id, article.id));

                console.log(`✅ Success ID: ${article.id} -> [${parsed.category}] ${parsed.title_zh}`);
            } catch (err: unknown) {
                const errMsg = err instanceof Error ? err.message : String(err);
                console.error(`❌ Failed to process article ID: ${article.id}:`, errMsg.substring(0, 100));
                await db.update(articles)
                    .set({ translationError: errMsg })
                    .where(eq(articles.id, article.id));
            }

            // Kimi API RPM 限制，保守设置 2 秒间隔
            await new Promise(r => setTimeout(r, 2000));
        }

    } catch (error) {
        console.error('Fatal error in AI translator:', error);
    }

    console.log(`[${new Date().toISOString()}] AI Translator Worker finished.`);
}

// 允许直接执行文件
if (require.main === module) {
    processUntranslatedArticles().then(() => process.exit(0)).catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
