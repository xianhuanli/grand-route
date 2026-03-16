import { and, desc, eq, gte, sql } from 'drizzle-orm';

import { db } from '../db';
import { articles, storyClusters } from '../db/schema';

const CLUSTER_LOOKBACK_HOURS = Number(process.env.CLUSTER_LOOKBACK_HOURS ?? 36);
const MIN_OVERALL_SCORE = Number(process.env.CLUSTER_MIN_SCORE ?? 0.52);
const MAX_CLUSTER_FEATURE_TOKENS = Number(process.env.CLUSTER_MAX_TOKENS ?? 24);
const ACTION_KEYWORDS = [
  '获准科创板上市', '净卖出额创新高', '净卖出额突破', '完成数千万融资', '完成超千万融资',
  '发布', '推出', '成立', '融资', '获批', '上市', 'ipo', '签约', '中标', '订单', '财报', '销售额',
  '增长', '下跌', '上涨', '评估', '邀请', '加入', '落地', '开店', '收购', '合作', '计划', '宣布',
  '升级', '运营', '增持', '减持', '回购', '理财', '送', '入轨', '创纪录', '突破', '创新高', '达成',
];
const SUBJECT_BREAK_KEYWORDS = [
  '拟用', '拟', '将', '正', '欲', '在', '于', '与', '向', '对', '就', '被', '把',
  ...ACTION_KEYWORDS,
];
const STOPWORDS = new Set([
  '最新', '重磅', '突发', '回应', '宣布', '发布', '推出', '完成', '正式', '独家', '今日', '刚刚', '报道', '消息', '显示',
  '首次', '进行', '实现', '全球', '中国', '美国', '公司', '团队', '研究', '论文', '模型', '系统', '平台', '技术', '产品',
  '集团', '旗下', '计划', '拟用', '同比', '环比', '收入', '业绩', '发布会', '官方', '市场', '资本', '科技', '智能', '半导体',
]);

interface ClusterCandidate {
  id: number;
  topicLabel: string;
  topicTokens: string[];
  category: string | null;
  importance: string | null;
  representativeArticleId: number | null;
  latestPublishedAt: Date | null;
  articleCount: number | null;
  sourceCount: number | null;
}

interface FeatureSet {
  subject: string[];
  event: string[];
  numeric: string[];
  general: string[];
}

interface MatchScore {
  subjectOverlap: number;
  eventOverlap: number;
  numericOverlap: number;
  overallScore: number;
  quality: number;
}

export interface ClusterAssignmentInput {
  articleId: number;
  sourceId: number | null;
  category: string | null;
  importance: 'breaking' | 'urgent' | 'normal';
  publishedAt: Date | null;
  title: string;
  tags: string[];
}

function normalizeText(text: string) {
  return text
    .toLowerCase()
    .replace(/[【】\[\]（）()<>《》“”"'`‘’]/g, ' ')
    .replace(/[,:;!?，。！？；：、|/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function trimToken(token: string) {
  return token.trim().replace(/\s+/g, ' ');
}

function collectAsciiTokens(text: string) {
  return text.match(/[a-z0-9][a-z0-9.+-]{1,}/g) ?? [];
}

function collectNumberTokens(text: string) {
  return text.match(/[0-9]+(?:\.[0-9]+)?(?:%|亿|万|元|美元|港元|月|年|b|m|k)?/gi) ?? [];
}

function collectChinesePhrases(text: string) {
  return text.match(/[\u4e00-\u9fff]{2,}/g) ?? [];
}

function collectChineseWindows(segment: string, minSize = 4, maxSize = 6) {
  const tokens: string[] = [];
  const normalized = segment.trim();

  if (normalized.length <= maxSize) {
    tokens.push(normalized);
    return tokens;
  }

  for (let size = minSize; size <= maxSize; size++) {
    if (normalized.length < size) {
      continue;
    }

    for (let index = 0; index <= normalized.length - size; index++) {
      tokens.push(normalized.slice(index, index + size));
    }
  }

  tokens.push(normalized.slice(0, Math.min(maxSize, normalized.length)));
  tokens.push(normalized.slice(Math.max(0, normalized.length - Math.min(maxSize, normalized.length))));
  return tokens;
}

function collectLeadingChineseWindows(segment: string, minSize = 2, maxSize = 6) {
  const tokens: string[] = [];
  const normalized = segment.trim();

  if (!normalized) {
    return tokens;
  }

  const upperBound = Math.min(maxSize, normalized.length);
  for (let size = Math.min(minSize, upperBound); size <= upperBound; size++) {
    tokens.push(normalized.slice(0, size));
  }

  return tokens;
}

function dedupeTokens(tokens: string[], limit: number) {
  const values: string[] = [];
  const seen = new Set<string>();

  for (const rawToken of tokens) {
    const token = trimToken(rawToken);
    if (!token || token.length < 2 || STOPWORDS.has(token) || seen.has(token)) {
      continue;
    }
    seen.add(token);
    values.push(token);
    if (values.length >= limit) {
      break;
    }
  }

  return values;
}

function findActionIndex(text: string) {
  let bestIndex = -1;
  let bestKeyword = '';

  for (const keyword of ACTION_KEYWORDS) {
    const index = text.indexOf(keyword);
    if (index === -1) {
      continue;
    }
    if (bestIndex === -1 || index < bestIndex || (index === bestIndex && keyword.length > bestKeyword.length)) {
      bestIndex = index;
      bestKeyword = keyword;
    }
  }

  return { bestIndex, bestKeyword };
}

function splitSubjectAndEvent(title: string) {
  const normalized = normalizeText(title);
  const { bestIndex, bestKeyword } = findActionIndex(normalized);

  if (bestIndex > 0) {
    return {
      subjectText: normalized.slice(0, bestIndex).trim(),
      eventText: normalized.slice(bestIndex).trim(),
      actionKeyword: bestKeyword,
    };
  }

  const firstSpace = normalized.indexOf(' ');
  if (firstSpace > 0) {
    return {
      subjectText: normalized.slice(0, firstSpace).trim(),
      eventText: normalized.slice(firstSpace + 1).trim() || normalized,
      actionKeyword: '',
    };
  }

  return {
    subjectText: normalized.slice(0, Math.min(8, normalized.length)).trim(),
    eventText: normalized,
    actionKeyword: '',
  };
}

function extractFeatureTokens(text: string, allowWholePhrase = true) {
  const chinesePhrases = collectChinesePhrases(text).flatMap((phrase) => {
    if (allowWholePhrase) {
      return [phrase, ...collectChineseWindows(phrase)];
    }
    return collectChineseWindows(phrase);
  });

  return [
    ...chinesePhrases,
    ...collectAsciiTokens(text),
  ];
}

function findSubjectBoundary(text: string) {
  let boundary = text.length;

  for (const keyword of SUBJECT_BREAK_KEYWORDS) {
    const index = text.indexOf(keyword);
    if (index >= 2) {
      boundary = Math.min(boundary, index);
    }
  }

  const digitIndex = text.search(/[0-9]/);
  if (digitIndex >= 2) {
    boundary = Math.min(boundary, digitIndex);
  }

  return boundary;
}

function extractSubjectCore(text: string) {
  const normalized = normalizeText(text);
  if (!normalized) {
    return '';
  }

  const boundary = findSubjectBoundary(normalized);
  const sliced = normalized.slice(0, boundary).trim();
  if (sliced) {
    return sliced;
  }

  const [firstWord = normalized] = normalized.split(' ');
  return firstWord.trim();
}

function extractSubjectTokens(text: string) {
  const core = extractSubjectCore(text);
  if (!core) {
    return [];
  }

  const chinese = collectChinesePhrases(core).flatMap((phrase) => ([
    phrase,
    ...collectLeadingChineseWindows(phrase),
  ]));
  const ascii = collectAsciiTokens(core).filter((token) => !/^[0-9]/.test(token));

  return [...chinese, ...ascii];
}

function encodeFeatureTokens(featureSet: FeatureSet) {
  const encoded = [
    ...featureSet.subject.map((token) => `s:${token}`),
    ...featureSet.event.map((token) => `e:${token}`),
    ...featureSet.numeric.map((token) => `n:${token}`),
    ...featureSet.general.map((token) => `k:${token}`),
  ];

  return encoded.slice(0, MAX_CLUSTER_FEATURE_TOKENS);
}

function decodeFeatureTokens(tokens: string[] = []): FeatureSet {
  const featureSet: FeatureSet = { subject: [], event: [], numeric: [], general: [] };

  for (const token of tokens) {
    if (!token.includes(':')) {
      featureSet.general.push(token);
      continue;
    }

    const [prefix, ...rest] = token.split(':');
    const value = rest.join(':').trim();
    if (!value) {
      continue;
    }

    if (prefix === 's') featureSet.subject.push(value);
    else if (prefix === 'e') featureSet.event.push(value);
    else if (prefix === 'n') featureSet.numeric.push(value);
    else featureSet.general.push(value);
  }

  return featureSet;
}

function buildFeatureSet(title: string, tags: string[] = []): FeatureSet {
  const { subjectText, eventText, actionKeyword } = splitSubjectAndEvent(title);
  const normalizedTags = tags.map((tag) => normalizeText(tag)).filter(Boolean);

  const subject = dedupeTokens([
    ...extractSubjectTokens(subjectText),
    ...normalizedTags.flatMap((tag) => extractSubjectTokens(tag)),
  ], 6);

  const event = dedupeTokens([
    ...(actionKeyword ? [actionKeyword] : []),
    ...extractFeatureTokens(eventText, false),
    ...normalizedTags.flatMap((tag) => extractFeatureTokens(tag, false)),
  ], 10);

  const numeric = dedupeTokens([
    ...collectNumberTokens(title),
    ...normalizedTags.flatMap((tag) => collectNumberTokens(tag)),
  ], 4);

  const general = dedupeTokens([
    ...extractFeatureTokens(normalizeText(title), true),
    ...normalizedTags.flatMap((tag) => extractFeatureTokens(tag, true)),
  ], 10);

  return { subject, event, numeric, general };
}

export function extractTopicTokens(title: string, tags: string[] = []) {
  return encodeFeatureTokens(buildFeatureSet(title, tags));
}

function compactTopicLabel(title: string) {
  const normalized = title.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 32) {
    return normalized;
  }
  return `${normalized.slice(0, 31)}…`;
}

function getSortAt(publishedAt: Date | null) {
  return publishedAt ?? new Date();
}

function severityScore(importance: string | null | undefined) {
  switch (importance) {
    case 'breaking':
      return 3;
    case 'urgent':
      return 2;
    default:
      return 1;
  }
}

function sharedTokenCount(left: string[], right: string[]) {
  const rightSet = new Set(right);
  return left.filter((token) => rightSet.has(token)).length;
}

function similarityScore(left: string[], right: string[]) {
  if (left.length === 0 || right.length === 0) {
    return 0;
  }

  const overlap = sharedTokenCount(left, right);
  return (2 * overlap) / (left.length + right.length);
}

function calculateMatchScore(articleFeatures: FeatureSet, clusterFeatures: FeatureSet): MatchScore {
  const subjectOverlap = sharedTokenCount(articleFeatures.subject, clusterFeatures.subject);
  const eventOverlap = sharedTokenCount(articleFeatures.event, clusterFeatures.event);
  const numericOverlap = sharedTokenCount(articleFeatures.numeric, clusterFeatures.numeric);
  const leftCombined = [...articleFeatures.subject, ...articleFeatures.event, ...articleFeatures.numeric, ...articleFeatures.general];
  const rightCombined = [...clusterFeatures.subject, ...clusterFeatures.event, ...clusterFeatures.numeric, ...clusterFeatures.general];
  const overallScore = similarityScore(leftCombined, rightCombined);
  const quality = subjectOverlap * 4 + eventOverlap * 5 + numericOverlap * 3 + overallScore;

  return { subjectOverlap, eventOverlap, numericOverlap, overallScore, quality };
}

function shouldUseCandidate(score: MatchScore) {
  if (score.subjectOverlap >= 1 && score.eventOverlap >= 1) {
    return true;
  }

  if (score.subjectOverlap >= 1 && score.numericOverlap >= 1 && score.overallScore >= MIN_OVERALL_SCORE) {
    return true;
  }

  if (score.eventOverlap >= 2 && score.numericOverlap >= 1) {
    return true;
  }

  if (score.overallScore >= MIN_OVERALL_SCORE && (score.subjectOverlap >= 1 || score.eventOverlap >= 2)) {
    return true;
  }

  return false;
}

function selectTopicTokens(existing: string[] | null | undefined, incoming: string[], replaceRepresentative: boolean) {
  if (replaceRepresentative || !existing?.length) {
    return incoming.slice(0, MAX_CLUSTER_FEATURE_TOKENS);
  }

  return existing.slice(0, MAX_CLUSTER_FEATURE_TOKENS);
}

function shouldReplaceRepresentative(cluster: ClusterCandidate, article: ClusterAssignmentInput) {
  const clusterScore = severityScore(cluster.importance);
  const articleScore = severityScore(article.importance);

  if (articleScore > clusterScore) {
    return true;
  }

  const clusterTime = getSortAt(cluster.latestPublishedAt);
  const articleTime = getSortAt(article.publishedAt);
  return articleScore === clusterScore && articleTime >= clusterTime;
}

async function findBestCluster(article: ClusterAssignmentInput, topicTokens: string[]) {
  const lookbackThreshold = new Date(getSortAt(article.publishedAt).getTime() - CLUSTER_LOOKBACK_HOURS * 60 * 60 * 1000);
  const conditions = [gte(storyClusters.latestPublishedAt, lookbackThreshold)];

  if (article.category && article.category !== '其他') {
    conditions.push(eq(storyClusters.category, article.category));
  }

  const candidates = await db
    .select({
      id: storyClusters.id,
      topicLabel: storyClusters.topicLabel,
      topicTokens: storyClusters.topicTokens,
      category: storyClusters.category,
      importance: storyClusters.importance,
      representativeArticleId: storyClusters.representativeArticleId,
      latestPublishedAt: storyClusters.latestPublishedAt,
      articleCount: storyClusters.articleCount,
      sourceCount: storyClusters.sourceCount,
    })
    .from(storyClusters)
    .where(and(...conditions))
    .orderBy(desc(storyClusters.latestPublishedAt))
    .limit(50);

  const articleFeatures = decodeFeatureTokens(topicTokens);
  let bestMatch: { cluster: ClusterCandidate; score: MatchScore } | null = null;

  for (const cluster of candidates) {
    const clusterFeatures = decodeFeatureTokens(cluster.topicTokens ?? []);
    const score = calculateMatchScore(articleFeatures, clusterFeatures);

    if (!shouldUseCandidate(score)) {
      continue;
    }

    if (!bestMatch || score.quality > bestMatch.score.quality) {
      bestMatch = { cluster, score };
    }
  }

  return bestMatch?.cluster ?? null;
}

async function incrementSourceCountIfNeeded(clusterId: number, sourceId: number | null) {
  if (!sourceId) {
    return 0;
  }

  const existingSourceRows = await db
    .select({ count: sql<number>`count(*)` })
    .from(articles)
    .where(and(eq(articles.storyClusterId, clusterId), eq(articles.sourceId, sourceId)));

  return Number(existingSourceRows[0]?.count ?? 0) > 0 ? 0 : 1;
}

export async function assignArticleToCluster(article: ClusterAssignmentInput) {
  const title = article.title.trim() || '未命名事件';
  const topicTokens = extractTopicTokens(title, article.tags);
  const topicLabel = compactTopicLabel(title);
  const sortAt = getSortAt(article.publishedAt);
  const bestCluster = await findBestCluster(article, topicTokens);

  if (!bestCluster) {
    const [cluster] = await db
      .insert(storyClusters)
      .values({
        topicLabel,
        topicTokens,
        category: article.category,
        importance: article.importance,
        representativeArticleId: article.articleId,
        latestPublishedAt: sortAt,
        articleCount: 1,
        sourceCount: article.sourceId ? 1 : 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning({ id: storyClusters.id, topicLabel: storyClusters.topicLabel });

    await db
      .update(articles)
      .set({ storyClusterId: cluster.id, topicKey: cluster.topicLabel })
      .where(eq(articles.id, article.articleId));

    return cluster.id;
  }

  const extraSourceCount = await incrementSourceCountIfNeeded(bestCluster.id, article.sourceId);
  const useArticleAsRepresentative = shouldReplaceRepresentative(bestCluster, article);

  await db
    .update(storyClusters)
    .set({
      topicLabel: useArticleAsRepresentative ? topicLabel : bestCluster.topicLabel,
      topicTokens: selectTopicTokens(bestCluster.topicTokens ?? [], topicTokens, useArticleAsRepresentative),
      importance: severityScore(article.importance) > severityScore(bestCluster.importance) ? article.importance : (bestCluster.importance ?? 'normal'),
      representativeArticleId: useArticleAsRepresentative ? article.articleId : bestCluster.representativeArticleId,
      latestPublishedAt: sortAt > getSortAt(bestCluster.latestPublishedAt) ? sortAt : bestCluster.latestPublishedAt,
      articleCount: (bestCluster.articleCount ?? 0) + 1,
      sourceCount: (bestCluster.sourceCount ?? 0) + extraSourceCount,
      updatedAt: new Date(),
    })
    .where(eq(storyClusters.id, bestCluster.id));

  await db
    .update(articles)
    .set({ storyClusterId: bestCluster.id, topicKey: useArticleAsRepresentative ? topicLabel : bestCluster.topicLabel })
    .where(eq(articles.id, article.articleId));

  return bestCluster.id;
}
