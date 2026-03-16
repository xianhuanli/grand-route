'use client';

import { APP_VERSION_LABEL } from '@/lib/app-config';
import { formatRelativeTime } from '@/lib/utils';
import { api } from '@/trpc/react';
import { Flame, Sparkles, ExternalLink } from 'lucide-react';

import { ClusterSourcesButton } from './ClusterSourcesButton';

function getImportanceText(importance: string | null) {
  switch (importance) {
    case 'breaking':
      return '重磅';
    case 'urgent':
      return '高优';
    default:
      return '关注';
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

export function BreakingSidebar() {
  const { data: breakingNews, isLoading } = api.article.getBreakingNews.useQuery(undefined, {
    refetchInterval: 60_000,
  });

  return (
    <aside className="space-y-4 xl:sticky xl:top-6">
      <section className="overflow-hidden rounded-[32px] border border-white/60 bg-white/85 shadow-[0_20px_80px_-28px_rgba(15,23,42,0.35)] backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88">
        <div className="border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_left,rgba(248,113,113,0.18),transparent_36%),radial-gradient(circle_at_top_right,rgba(56,189,248,0.15),transparent_32%)] px-6 py-6 dark:border-slate-800">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-200/80 bg-white/80 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-red-600 uppercase dark:border-red-500/20 dark:bg-slate-950/70 dark:text-red-300">
                <Flame className="h-3.5 w-3.5" />
                重磅精选
              </div>
              <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">过去 24 小时最值得盯住的 20 条动态</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                基于 AI 重要性判断、同题簇规模与时效性综合排序，稳定展示过去 24 小时内最重要的事件。
              </p>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/70 px-4 py-3 text-right text-xs text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Grand Route {APP_VERSION_LABEL}</div>
              <div className="mt-1">AI 监测视图</div>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {isLoading && Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-3xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
              <div className="mt-3 h-3 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
              <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}

          {!isLoading && (!breakingNews || breakingNews.length === 0) && (
            <div className="rounded-3xl border border-dashed border-slate-300 px-5 py-12 text-center dark:border-slate-700">
              <Sparkles className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">当前 24 小时窗口内暂无可展示的高价值事件，系统会继续自动刷新。</p>
            </div>
          )}

          {breakingNews?.map((item, index) => (
            <div
              key={item.id}
              className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-950/55 dark:hover:shadow-sky-950/20"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-[11px] font-semibold text-white dark:bg-sky-500 dark:text-slate-950">
                    {index + 1}
                  </span>
                  <span className={`rounded-full border px-2.5 py-1 font-medium ${getImportanceClass(item.importance)}`}>
                    {getImportanceText(item.importance)}
                  </span>
                  {item.category && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-900/70">{item.category}</span>
                  )}
                </div>
                <span className="text-xs text-slate-400">{formatRelativeTime(item.publishedAt || new Date())}</span>
              </div>

              <a
                href={item.url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-semibold leading-7 text-slate-900 transition group-hover:text-red-600 dark:text-slate-100 dark:group-hover:text-red-300">
                    {item.title}
                  </h3>
                  {item.summary && (
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                      {item.summary}
                    </p>
                  )}
                </div>
                <ExternalLink className="mt-1 h-4 w-4 flex-shrink-0 text-slate-400 transition group-hover:text-red-500" />
              </a>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{item.sourceName || '未知信源'}</span>
                {(item.sourceCount ?? 0) > 1 && (
                  <span>{item.sourceCount} 个信源 / {item.articleCount} 篇报道</span>
                )}
                {item.tags?.slice(0, 2).map((tag) => (
                  <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-900/70">#{tag}</span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={item.url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
                >
                  原文链接
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <ClusterSourcesButton
                  clusterId={item.id}
                  title={item.title}
                  articleCount={item.articleCount}
                  sourceCount={item.sourceCount}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
