'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Compass, ExternalLink, Search, Shield, Sparkles, Tag } from 'lucide-react';

import { BreakingSidebar } from '@/components/BreakingTicker';
import { ClusterSourcesButton } from '@/components/ClusterSourcesButton';
import { SearchModal } from '@/components/SearchModal';
import { APP_DESCRIPTION, APP_EN_NAME, APP_NAME, APP_VERSION_LABEL } from '@/lib/app-config';
import { formatRelativeTime } from '@/lib/utils';
import { api } from '@/trpc/react';

function getImportanceLabel(importance: string | null) {
  switch (importance) {
    case 'breaking':
      return '重磅';
    case 'urgent':
      return '重要';
    default:
      return '跟进';
  }
}

function getImportanceClass(importance: string | null) {
  switch (importance) {
    case 'breaking':
      return 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200';
    case 'urgent':
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200';
  }
}

function formatTimelineClock(date: Date) {
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatTimelineDate(date: Date) {
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<string | undefined>();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const { data: categories } = api.article.getCategories.useQuery();
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = api.article.getTimeline.useInfiniteQuery(
    { limit: 20, categoryId: activeCategory },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  const timelineItems = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  );

  return (
    <div className="min-h-screen px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <div className="mx-auto max-w-[1600px]">
        <header className="overflow-hidden rounded-[36px] border border-white/60 bg-white/85 p-6 shadow-[0_24px_100px_-35px_rgba(15,23,42,0.45)] backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-sky-50/90 px-4 py-1.5 text-xs font-semibold tracking-[0.18em] text-sky-700 uppercase dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
                  <Compass className="h-3.5 w-3.5" />
                  {APP_EN_NAME} {APP_VERSION_LABEL}
                </span>
                <span className="rounded-full border border-slate-200/80 bg-white/80 px-4 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                  事件时间线 + 24h 重磅精选
                </span>
              </div>
              <h1 className="text-4xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
                {APP_NAME}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600 dark:text-slate-300 sm:text-lg">
                {APP_DESCRIPTION}。左侧按时间串联全球事件脉络，右侧持续追踪过去 24 小时最重要的新闻，让你第一眼看到真正值得盯住的变化。
              </p>
              <div className="mt-5 flex flex-wrap gap-3 text-sm text-slate-600 dark:text-slate-300">
                <span className="rounded-full border border-white/70 bg-white/75 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/60">AI 自动翻译与重要性评估</span>
                <span className="rounded-full border border-white/70 bg-white/75 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/60">同题簇聚合 + 全部信源展开</span>
                <span className="rounded-full border border-white/70 bg-white/75 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/60">Grand Route 1.0 首版界面</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-5 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
              >
                <Search className="h-4 w-4" />
                全站搜索
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                <Shield className="h-4 w-4" />
                管理后台
              </Link>
            </div>
          </div>
        </header>

        <main className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_430px]">
          <section className="overflow-hidden rounded-[36px] border border-white/60 bg-white/80 p-5 shadow-[0_20px_90px_-30px_rgba(15,23,42,0.35)] backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88 sm:p-6">
            <div className="border-b border-slate-200/70 pb-6 dark:border-slate-800">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    单列事件时间线
                  </div>
                  <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">时间线事件</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    时间轴固定在最左侧，时间信息单列展示在右边，方便连续浏览整天的重要变化。
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  当前筛选：{activeCategory || '全部领域'}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveCategory(undefined)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    !activeCategory
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'border border-slate-200/80 bg-white/80 text-slate-600 hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300'
                  }`}
                >
                  全部
                </button>
                {categories?.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setActiveCategory(category.name)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      activeCategory === category.name
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                        : 'border border-slate-200/80 bg-white/80 text-slate-600 hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300'
                    }`}
                  >
                    {category.icon} {category.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative mt-6">
              <div className="absolute bottom-4 left-3 top-4 w-px bg-gradient-to-b from-transparent via-slate-300 to-transparent dark:via-slate-700" />

              {isLoading && timelineItems.length === 0 && (
                <div className="rounded-3xl border border-dashed border-slate-300 px-4 py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  正在装载全球事件时间线...
                </div>
              )}

              {!isLoading && timelineItems.length === 0 && (
                <div className="rounded-3xl border border-dashed border-slate-300 px-4 py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  当前筛选下还没有事件，稍后系统会继续自动补充。
                </div>
              )}

              <div className="space-y-5">
                {timelineItems.map((item) => {
                  const publishedAt = new Date(item.publishedAt || new Date());

                  return (
                    <article key={item.id} className="relative pl-10">
                      <div className="absolute left-[7px] top-8 h-3.5 w-3.5 rounded-full border-4 border-white bg-slate-950 shadow-sm dark:border-[#07111f] dark:bg-sky-400" />

                      <div className="grid gap-3 md:grid-cols-[112px_minmax(0,1fr)] md:gap-5">
                        <div className="pt-2 text-left md:text-right">
                          <div className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                            {formatTimelineClock(publishedAt)}
                          </div>
                          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {formatTimelineDate(publishedAt)}
                          </div>
                          <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                            {formatRelativeTime(publishedAt)}
                          </div>
                        </div>

                        <div className="rounded-[28px] border border-slate-200/80 bg-white/85 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-950/55 dark:hover:shadow-sky-950/20">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
                              {item.sourceName || '未知信源'}
                            </span>
                            {(item.sourceCount ?? 0) > 1 && (
                              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                                {item.sourceCount} 个信源 / {item.articleCount} 篇报道
                              </span>
                            )}
                            <span className={`rounded-full border px-2.5 py-1 font-medium ${getImportanceClass(item.importance)}`}>
                              {getImportanceLabel(item.importance)}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-900/70">
                              {item.category || '综合资讯'}
                            </span>
                          </div>

                          <div className="mt-4 flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <a
                                href={item.url || '#'}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group inline-flex items-start gap-2"
                              >
                                <h3 className="text-xl font-semibold leading-8 text-slate-950 transition group-hover:text-sky-600 dark:text-white dark:group-hover:text-sky-300">
                                  {item.title}
                                </h3>
                                <ExternalLink className="mt-2 h-4 w-4 flex-shrink-0 text-slate-400 transition group-hover:text-sky-500" />
                              </a>
                              <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400">
                                {item.summary || '该事件已完成聚合，点击原文或全部信源可查看完整报道细节。'}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <a
                              href={item.url || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
                            >
                              打开原文
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <ClusterSourcesButton
                              clusterId={item.id}
                              title={item.title}
                              articleCount={item.articleCount}
                              sourceCount={item.sourceCount}
                            />
                          </div>

                          {item.tags && item.tags.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {item.tags.slice(0, 4).map((tag) => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-900/70 dark:text-slate-300"
                                >
                                  <Tag className="h-3 w-3" />
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {hasNextPage && (
              <div className="mt-8 flex justify-center">
                <button
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
                >
                  {isFetchingNextPage ? '正在加载更多...' : '加载更多事件'}
                </button>
              </div>
            )}
          </section>

          <BreakingSidebar />
        </main>
      </div>

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
}
