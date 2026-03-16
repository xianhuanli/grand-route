import OpenAI from 'openai';
import { eq, sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import { pathToFileURL } from 'url';

import { db } from '../db';
import { articles, sources } from '../db/schema';
import { assignArticleToCluster } from './topic-clustering';

dotenv.config({ path: '.env.local' });

const apiKey = process.env.KIMI_API_KEY;
const client = apiKey
  ? new OpenAI({
      apiKey,
      baseURL: 'https://api.moonshot.cn/v1',
    })
  : null;

const MODEL = process.env.KIMI_MODEL || 'moonshot-v1-8k';
const BATCH_SIZE = Number(process.env.TRANSLATOR_BATCH_SIZE ?? 15);
const SOURCE_TEXT_LIMIT = Number(process.env.TRANSLATOR_SOURCE_TEXT_LIMIT ?? 2500);
const REQUEST_INTERVAL_MS = Number(process.env.TRANSLATOR_REQUEST_INTERVAL_MS ?? 1500);
const VALID_CATEGORIES = new Set(['AI', '芯片', '机器人', '航天', '顶刊科研', '学术话题', '生物医学', '其他']);
const VALID_IMPORTANCE = new Set(['breaking', 'urgent', 'normal']);

interface TranslationResult {
  title_zh: string;
  summary_zh: string;
  category: string;
  tags: string[];
  importance: 'breaking' | 'urgent' | 'normal';
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonPayload(rawText: string) {
  const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');

    if (start === -1 || end === -1 || end <= start) {
      throw new Error(`No JSON object found in model response: ${cleaned.slice(0, 200)}`);
    }

    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

function normalizeText(value: unknown, fallback = '') {
  if (typeof value !== 'string') {
    return fallback;
  }

  return value.trim();
}

function normalizeTags(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((item) => normalizeText(item))
        .filter(Boolean)
        .slice(0, 3)
    )
  );
}

function normalizeTranslationResult(
  raw: unknown,
  article: {
    titleOriginal: string | null;
    summaryOriginal: string | null;
    contentOriginal: string | null;
  }
): TranslationResult {
  const result = (raw ?? {}) as Partial<TranslationResult>;
  const fallbackSummary = normalizeText(article.summaryOriginal || article.contentOriginal || '').slice(0, 220);

  const category = normalizeText(result.category, '其他');
  const importance = normalizeText(result.importance, 'normal') as TranslationResult['importance'];

  return {
    title_zh: normalizeText(result.title_zh, normalizeText(article.titleOriginal, '无标题')),
    summary_zh: normalizeText(result.summary_zh, fallbackSummary),
    category: VALID_CATEGORIES.has(category) ? category : '其他',
    tags: normalizeTags(result.tags),
    importance: VALID_IMPORTANCE.has(importance) ? importance : 'normal',
  };
}

export async function processUntranslatedArticles() {
  if (!client) {
    throw new Error('KIMI_API_KEY environment variable is missing.');
  }

  console.log(`[${new Date().toISOString()}] Starting AI Translator Worker (Kimi)...`);

  try {
    const pendingArticles = await db
      .select({
        id: articles.id,
        sourceId: articles.sourceId,
        titleOriginal: articles.titleOriginal,
        summaryOriginal: articles.summaryOriginal,
        contentOriginal: articles.contentOriginal,
        language: articles.language,
        publishedAt: articles.publishedAt,
        sourceName: sources.name,
      })
      .from(articles)
      .innerJoin(sources, eq(articles.sourceId, sources.id))
      .where(eq(articles.isAnalyzed, false))
      .orderBy(sql`${articles.publishedAt} DESC`, sql`${articles.id} DESC`)
      .limit(BATCH_SIZE);

    console.log(`Found ${pendingArticles.length} articles waiting for processing.`);

    for (const article of pendingArticles) {
      console.log(`Processing article ID: ${article.id} from [${article.sourceName}]...`);

      const prompt = `你是一个专业的科技新闻分类与内容处理助手。请仔细阅读下面的原文，完成以下任务：
1. 如果原文不是中文，请给出准确且符合中文阅读习惯的标题（title_zh）；如果原文已是中文，请给出更凝练、更适合资讯流展示的中文标题。
2. 写一段2到3句话的精要中文摘要（summary_zh），保留核心事实、主体、影响和关键数字。
3. 选择最合适的赛道分类名称（category）。必须严格从以下分类中选择一个：AI, 芯片, 机器人, 航天, 顶刊科研, 学术话题, 生物医学, 其他。
4. 提取1到3个关键词作为标签（tags）。
5. 评估重要性（importance），仅可从 breaking / urgent / normal 中选一个。

原文语言：${article.language || '未知'}
原文标题：${article.titleOriginal || '无标题'}
原文内容/摘要：${(article.summaryOriginal || article.contentOriginal || '').substring(0, SOURCE_TEXT_LIMIT)}
信源媒体：${article.sourceName}

请严格输出 JSON 对象，不要附加说明文字：
{"title_zh":"标题","summary_zh":"摘要","category":"分类","tags":["标签1","标签2"],"importance":"normal"}`;

      try {
        const completion = await client.chat.completions.create({
          model: MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
        });

        const rawText = completion.choices[0]?.message?.content || '';
        const parsed = normalizeTranslationResult(extractJsonPayload(rawText), article);
        const processedAt = new Date();

        await db
          .update(articles)
          .set({
            titleZh: parsed.title_zh,
            summaryZh: parsed.summary_zh,
            category: parsed.category,
            tags: parsed.tags,
            importance: parsed.importance,
            isTranslated: true,
            isAnalyzed: true,
            translatedAt: article.language === 'zh' ? null : processedAt,
            analyzedAt: processedAt,
            translationError: null,
          })
          .where(eq(articles.id, article.id));

        const clusterId = await assignArticleToCluster({
          articleId: article.id,
          sourceId: article.sourceId,
          category: parsed.category,
          importance: parsed.importance,
          publishedAt: article.publishedAt,
          title: parsed.title_zh || article.titleOriginal || '未命名事件',
          tags: parsed.tags,
        });

        console.log(`✅ Success ID: ${article.id} -> [${parsed.category}] ${parsed.title_zh} (cluster ${clusterId})`);
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : String(error);
        console.error(`❌ Failed to process article ID: ${article.id}:`, errMsg.substring(0, 150));

        await db
          .update(articles)
          .set({ translationError: errMsg.substring(0, 1000) })
          .where(eq(articles.id, article.id));
      }

      await sleep(REQUEST_INTERVAL_MS);
    }
  } catch (error) {
    console.error('Fatal error in AI translator:', error);
    throw error;
  }

  console.log(`[${new Date().toISOString()}] AI Translator Worker finished.`);
}

function isMainModule(metaUrl: string) {
  if (!process.argv[1]) {
    return false;
  }

  return pathToFileURL(process.argv[1]).href === metaUrl;
}

if (isMainModule(import.meta.url)) {
  processUntranslatedArticles().then(() => process.exit(0)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
