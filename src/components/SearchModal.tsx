'use client';

import { api } from '@/trpc/react';
import { formatRelativeTime } from '@/lib/utils';
import { Search, X, ExternalLink, Tag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const [query, setQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedQuery(query.trim());
        }, 300);

        return () => window.clearTimeout(timer);
    }, [query]);

    const { data, isLoading, fetchNextPage, hasNextPage } = api.article.search.useInfiniteQuery(
        { query: debouncedQuery, limit: 20 },
        {
            enabled: debouncedQuery.length > 0,
            getNextPageParam: (lastPage) => lastPage.nextCursor,
        }
    );

    const getImportanceColor = (imp: string | null) => {
        switch (imp) {
            case 'breaking': return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
            case 'urgent': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center pt-20 px-4"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white dark:bg-[#0A0A0A] rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] overflow-hidden border border-gray-200 dark:border-gray-800"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="搜索文章标题、摘要、标签..."
                                className="w-full pl-12 pr-12 py-3 bg-gray-50 dark:bg-gray-900 border-none rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                            />
                            <button
                                onClick={onClose}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="overflow-y-auto max-h-[calc(80vh-100px)] p-4">
                        {isLoading && debouncedQuery && (
                            <div className="text-center py-8 text-gray-500">搜索中...</div>
                        )}

                        {!debouncedQuery && (
                            <div className="text-center py-12 text-gray-400">
                                <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p>输入关键词开始搜索</p>
                            </div>
                        )}

                        {debouncedQuery && data?.pages[0]?.items.length === 0 && !isLoading && (
                            <div className="text-center py-12 text-gray-400">
                                <p>未找到相关文章</p>
                            </div>
                        )}

                        {data?.pages.map((page, pageIndex) => (
                            <div key={pageIndex} className="space-y-4">
                                {page.items.map((item) => (
                                    <a
                                        key={item.id}
                                        href={item.url || '#'}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block p-4 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all group"
                                    >
                                        <div className="flex items-start justify-between gap-3 mb-2">
                                            <h3 className="text-base font-medium group-hover:text-blue-600 dark:group-hover:text-blue-400 flex-1">
                                                {item.title}
                                            </h3>
                                            <ExternalLink className="w-4 h-4 text-gray-400 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>

                                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                                            {item.summary}
                                        </p>

                                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 flex-wrap">
                                            <span className={`px-2 py-0.5 rounded-full ${getImportanceColor(item.importance)}`}>
                                                {item.importance === 'breaking' ? '🔥 重磅' : item.importance === 'urgent' ? '⚡ 重要' : '📰 普通'}
                                            </span>
                                            <span>{item.sourceName}</span>
                                            {(item.sourceCount ?? 0) > 1 && (
                                                <>
                                                    <span>•</span>
                                                    <span>{item.sourceCount}源 / {item.articleCount}篇</span>
                                                </>
                                            )}
                                            <span>•</span>
                                            <span>{formatRelativeTime(item.publishedAt || new Date())}</span>
                                            {item.tags?.slice(0, 2).map((tag) => (
                                                <span key={tag} className="flex items-center gap-0.5">
                                                    <Tag className="w-3 h-3" /> {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </a>
                                ))}
                            </div>
                        ))}

                        {hasNextPage && (
                            <div className="text-center mt-4">
                                <button
                                    onClick={() => fetchNextPage()}
                                    disabled={isLoading}
                                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-sm rounded-full transition-colors disabled:opacity-50"
                                >
                                    加载更多
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
