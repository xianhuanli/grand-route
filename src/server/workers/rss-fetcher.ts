import Parser from 'rss-parser';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import * as dotenv from 'dotenv';
import { pathToFileURL } from 'url';

import { db } from '../db';
import { articles, sources } from '../db/schema';

dotenv.config({ path: '.env.local' });

type SourceRow = typeof sources.$inferSelect;
type ArticleInsert = typeof articles.$inferInsert;
type FeedItem = {
  link?: string;
  guid?: string;
  title?: string;
  contentSnippet?: string;
  content?: string;
  isoDate?: string;
  pubDate?: string;
  creator?: string;
  author?: string;
  ['content:encoded']?: string;
};

const parser = new Parser({
  customFields: {
    item: ['content:encoded', 'creator', 'author'],
  },
  timeout: 10000,
});

const DEFAULT_TICK_SECONDS = Number(process.env.FETCHER_TICK_SECONDS ?? 300);
const DEFAULT_CONCURRENCY = Number(process.env.FETCHER_CONCURRENCY ?? 5);
const DEFAULT_LOOKBACK_DAYS = Number(process.env.FETCHER_LOOKBACK_DAYS ?? 7);

export interface FetcherOptions {
  forceAll?: boolean;
  schedulerTickSeconds?: number;
  concurrency?: number;
  lookbackDays?: number;
}

interface FetchResult {
  sourceName: string;
  inserted: number;
  candidates: number;
  skipped: number;
  error?: string;
}

function generateGuid(url: string, title?: string) {
  return crypto.createHash('md5').update(`${url}-${title || ''}`).digest('hex');
}

function normalizePollInterval(pollInterval: number | null | undefined) {
  if (!pollInterval || pollInterval <= 0) {
    return 900;
  }

  return pollInterval;
}

function isSourceDue(source: SourceRow, schedulerTickSeconds: number, now: Date) {
  const pollInterval = normalizePollInterval(source.pollInterval);
  const epochSeconds = Math.floor(now.getTime() / 1000);
  return epochSeconds % pollInterval < schedulerTickSeconds;
}

function getCutoffDate(lookbackDays: number) {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - lookbackDays);
  return cutoff;
}

function resolvePublishedAt(item: FeedItem) {
  const rawDate = item.isoDate || item.pubDate;
  if (!rawDate) {
    return new Date();
  }

  const publishedAt = new Date(rawDate);
  if (Number.isNaN(publishedAt.getTime())) {
    return new Date();
  }

  return publishedAt;
}

function buildArticleInsert(source: SourceRow, item: FeedItem, publishedAt: Date): ArticleInsert {
  const url = item.link!;
  const guid = (item.guid || generateGuid(url, item.title)).substring(0, 500);

  return {
    sourceId: source.id,
    guid,
    url,
    titleOriginal: item.title || 'Untitled',
    summaryOriginal: item.contentSnippet || item.content || '',
    contentOriginal: item['content:encoded'] || item.content || '',
    language: source.language ?? 'en',
    category: source.category,
    author: item.creator || item.author || '',
    publishedAt,
    importance: 'normal',
    isTranslated: source.language === 'zh',
    isAnalyzed: false,
  };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>
) {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    while (true) {
      const currentIndex = nextIndex++;
      if (currentIndex >= items.length) {
        return;
      }

      results[currentIndex] = await mapper(items[currentIndex]!);
    }
  }

  const workerCount = Math.min(Math.max(concurrency, 1), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

async function fetchSource(source: SourceRow, cutoffDate: Date): Promise<FetchResult> {
  console.log(`Fetching [${source.name}] from ${source.rssUrl}...`);

  try {
    const feed = await parser.parseURL(source.rssUrl);
    const values: ArticleInsert[] = [];
    let skipped = 0;

    for (const item of feed.items as FeedItem[]) {
      if (!item.link) {
        skipped++;
        continue;
      }

      const publishedAt = resolvePublishedAt(item);
      if (publishedAt < cutoffDate) {
        skipped++;
        continue;
      }

      values.push(buildArticleInsert(source, item, publishedAt));
    }

    if (values.length === 0) {
      console.log(`ℹ️  [${source.name}] no recent items within lookback window.`);
      return { sourceName: source.name, inserted: 0, candidates: 0, skipped };
    }

    const result = await db
      .insert(articles)
      .values(values)
      .onConflictDoNothing({ target: articles.guid });

    const inserted = result.rowCount ?? 0;
    console.log(`✅ [${source.name}] fetched. Inserted ${inserted}/${values.length} new articles.`);

    return {
      sourceName: source.name,
      inserted,
      candidates: values.length,
      skipped,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`❌ Error fetching [${source.name}]: ${message}`);

    return {
      sourceName: source.name,
      inserted: 0,
      candidates: 0,
      skipped: 0,
      error: message,
    };
  }
}

export async function runFetcher(options: FetcherOptions = {}) {
  const forceAll = options.forceAll ?? process.env.FORCE_ALL_SOURCES === '1';
  const schedulerTickSeconds = options.schedulerTickSeconds ?? DEFAULT_TICK_SECONDS;
  const concurrency = options.concurrency ?? DEFAULT_CONCURRENCY;
  const lookbackDays = options.lookbackDays ?? DEFAULT_LOOKBACK_DAYS;
  const now = new Date();
  const cutoffDate = getCutoffDate(lookbackDays);

  console.log(`[${now.toISOString()}] Starting RSS Fetcher Worker...`);
  console.log(`Mode: ${forceAll ? 'full-scan' : `scheduled (${schedulerTickSeconds}s tick)`}`);

  try {
    const activeSources = await db.select().from(sources).where(eq(sources.isActive, true));
    const dueSources = forceAll
      ? activeSources
      : activeSources.filter((source) => isSourceDue(source, schedulerTickSeconds, now));

    console.log(`Found ${activeSources.length} active sources, ${dueSources.length} due for this run.`);

    if (dueSources.length === 0) {
      console.log('ℹ️  No sources are due right now.');
      return;
    }

    const results = await mapWithConcurrency(dueSources, concurrency, (source) => fetchSource(source, cutoffDate));

    const totalInserted = results.reduce((sum, result) => sum + result.inserted, 0);
    const totalCandidates = results.reduce((sum, result) => sum + result.candidates, 0);
    const failures = results.filter((result) => result.error);

    console.log(
      `[${new Date().toISOString()}] RSS Fetcher Worker finished. Inserted ${totalInserted}/${totalCandidates} new articles.`
    );

    if (failures.length > 0) {
      console.log(`⚠️  ${failures.length} sources failed in this run:`);
      for (const failure of failures) {
        console.log(`  - ${failure.sourceName}: ${failure.error}`);
      }
    }
  } catch (error) {
    console.error('Fatal error in fetcher:', error);
    throw error;
  }
}

function isMainModule(metaUrl: string) {
  if (!process.argv[1]) {
    return false;
  }

  return pathToFileURL(process.argv[1]).href === metaUrl;
}

if (isMainModule(import.meta.url)) {
  runFetcher({ forceAll: true }).then(() => process.exit(0)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
