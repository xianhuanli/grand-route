'use client';

import { api } from '@/trpc/react';
import { Flame, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatRelativeTime } from '@/lib/utils';

export function BreakingSidebar() {
    const { data: breakingNews } = api.article.getBreakingNews.useQuery(undefined, {
        refetchInterval: 60000, // 每60秒刷新一次
    });

    if (!breakingNews || breakingNews.length === 0) {
        return null;
    }

    return (
        <div className="w-80 flex-shrink-0 border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0A0A0A] overflow-y-auto h-screen sticky top-0">
            <div className="p-4 border-b border-gray-200 dark:border-gray-800 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-950/20 dark:to-orange-950/20">
                <div className="flex items-center gap-2">
                    <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                    >
                        <Flame className="w-5 h-5 text-red-600 dark:text-red-400" />
                    </motion.div>
                    <h2 className="font-bold text-lg text-red-600 dark:text-red-400">重磅突发</h2>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    24小时内最重要的 {breakingNews.length} 条消息
                </p>
            </div>

            <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {breakingNews.map((item, index) => (
                    <motion.a
                        key={item.id}
                        href={item.url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors group"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-xs font-bold text-red-600 dark:text-red-400">
                                {index + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-3 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                                    {item.title}
                                </h3>
                                <div className="flex items-center gap-2 mt-2 text-xs text-gray-500 dark:text-gray-400">
                                    <span>{item.sourceName}</span>
                                    <span>•</span>
                                    <span>{formatRelativeTime(item.publishedAt)}</span>
                                </div>
                                {item.tags && item.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {item.tags.slice(0, 2).map((tag) => (
                                            <span
                                                key={tag}
                                                className="px-2 py-0.5 text-xs rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-red-600 dark:group-hover:text-red-400 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                    </motion.a>
                ))}
            </div>
        </div>
    );
}
