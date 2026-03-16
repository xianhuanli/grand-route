'use client';

import { api } from '@/trpc/react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Layers3, Newspaper, X } from 'lucide-react';
import { useState } from 'react';

interface ClusterSourcesButtonProps {
  clusterId: number;
  title: string;
  articleCount?: number | null;
  sourceCount?: number | null;
  className?: string;
}

export function ClusterSourcesButton({
  clusterId,
  title,
  articleCount,
  sourceCount,
  className,
}: ClusterSourcesButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { data, isLoading } = api.article.getClusterArticles.useQuery(
    { clusterId },
    { enabled: isOpen }
  );

  if ((articleCount ?? 0) <= 1 && (sourceCount ?? 0) <= 1) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setIsOpen(true);
        }}
        className={cn(
          'inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:border-sky-500/50 dark:hover:text-sky-300',
          className
        )}
      >
        <Layers3 className="h-3.5 w-3.5" />
        查看全部信源
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-8 backdrop-blur-md"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-white/10 bg-white/95 shadow-2xl shadow-slate-950/20 dark:bg-[#07111f]/95"
            >
              <div className="border-b border-slate-200/70 px-6 py-5 dark:border-slate-800">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                      <Newspaper className="h-3.5 w-3.5" />
                      {sourceCount ?? data?.length ?? 0} 个信源 · {articleCount ?? data?.length ?? 0} 篇报道
                    </div>
                    <h3 className="text-xl font-semibold text-slate-950 dark:text-white">{title}</h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">聚合同题报道，支持直接打开每一个新闻源。</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3 overflow-y-auto px-6 py-5">
                {isLoading && (
                  <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    正在加载信源列表...
                  </div>
                )}

                {!isLoading && data?.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    暂时没有找到这个事件簇下的更多信源。
                  </div>
                )}

                {data?.map((item, index) => (
                  <a
                    key={item.id}
                    href={item.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-3xl border border-slate-200/80 bg-white/80 p-4 transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg hover:shadow-sky-100 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-sky-500/40 dark:hover:shadow-sky-950/20"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-200">
                          {index + 1}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-900/70">{item.sourceName || '未知信源'}</span>
                      </div>
                      <span>{formatRelativeTime(item.publishedAt || new Date())}</span>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold leading-6 text-slate-900 transition group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-300">
                          {item.title}
                        </h4>
                        {item.summary && (
                          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                            {item.summary}
                          </p>
                        )}
                      </div>
                      <ExternalLink className="mt-1 h-4 w-4 flex-shrink-0 text-slate-400 transition group-hover:text-sky-500" />
                    </div>
                  </a>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
