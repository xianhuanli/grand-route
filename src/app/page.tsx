'use client';

import { api } from '@/trpc/react';
import { formatRelativeTime } from '@/lib/utils';
import { ExternalLink, Tag, Search } from 'lucide-react';
import { useState } from 'react';
import { BreakingSidebar } from '@/components/BreakingTicker';
import { SearchModal } from '@/components/SearchModal';

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<string | undefined>();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const { data: categories } = api.article.getCategories.useQuery();
  const { data, isLoading, fetchNextPage, hasNextPage } = api.article.getTimeline.useInfiniteQuery(
    { limit: 20, categoryId: activeCategory },
    { getNextPageParam: (lastPage) => lastPage.nextCursor }
  );

  const getImportanceColor = (imp: string | null) => {
    switch (imp) {
      case 'breaking': return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800/50';
      case 'urgent': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300 border-orange-200 dark:border-orange-800/50';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700';
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* 主内容区域 - 左侧 */}
      <div className="flex-1 max-w-4xl mx-auto px-4 py-8">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2">伟大航路</h1>
              <p className="text-gray-500 dark:text-gray-400">全球顶级科技、AI与学术资讯聚合</p>
            </div>
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-full transition-colors"
            >
              <Search className="w-4 h-4" />
              <span className="text-sm">搜索</span>
            </button>
          </div>
        </header>

      {/* 分类过滤器 */}
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          onClick={() => setActiveCategory(undefined)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${!activeCategory ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 dark:bg-[#1A1A1A] dark:text-gray-300 dark:border-gray-800 dark:hover:bg-gray-800'}`}
        >
          全部
        </button>
        {categories?.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.name)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${activeCategory === cat.name ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 dark:bg-[#1A1A1A] dark:text-gray-300 dark:border-gray-800 dark:hover:bg-gray-800'}`}
          >
            {cat.icon} {cat.name}
          </button>
        ))}
      </div>

      {/* 时间线列表 */}
      <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-300 dark:before:via-gray-700 before:to-transparent">
        {isLoading && <div className="text-center py-10 opacity-50">加载中，请穿越风暴...</div>}

        {data?.pages.map((page, i) => (
          <div key={i} className="space-y-6">
            {page.items.map((item) => (
              <div key={item.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">

                {/* 时间轴中点 */}
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-[#111111] bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-400 font-bold shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm relative z-10 transition-colors">
                  <span className="text-xs">{new Date(item.publishedAt || new Date()).getHours().toString().padStart(2, '0')}:{new Date(item.publishedAt || new Date()).getMinutes().toString().padStart(2, '0')}</span>
                </div>

                {/* 资讯卡片 */}
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl shadow-[0_1px_3px_0_rgba(0,0,0,0.1),_0_1px_2px_0_rgba(0,0,0,0.06)] dark:shadow-[0_1px_3px_0_rgba(0,0,0,0.3)] bg-white dark:bg-[#1A1A1A] border border-gray-100 dark:border-gray-800 transition-all hover:shadow-md">
                  <div className="flex items-center justify-between mb-3 border-b border-gray-50 dark:border-gray-800/50 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded flex items-center gap-1">
                        {item.sourceName}
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {formatRelativeTime(item.publishedAt || new Date())}
                      </span>
                    </div>
                    {item.importance === 'breaking' && (
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold mb-2 leading-tight">
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-start gap-1">
                      {item.title}
                      <ExternalLink className="w-3 h-3 mt-1.5 shrink-0 opacity-50" />
                    </a>
                  </h3>

                  <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-4">
                    {item.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mt-auto pt-3">
                    <span className={`text-xs px-2 py-1 rounded-md border ${getImportanceColor(item.importance)}`}>
                      {item.category || '资讯'}
                    </span>
                    {item.tags?.slice(0, 3).map((tag) => (
                      <span key={tag} className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-0.5">
                        <Tag className="w-3 h-3" /> {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {hasNextPage && (
        <div className="text-center mt-8">
          <button
            onClick={() => fetchNextPage()}
            disabled={isLoading}
            className="px-6 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-sm font-medium rounded-full transition-colors disabled:opacity-50"
          >
            加载更多海域动态
          </button>
        </div>
      )}
      </div>

      {/* 突发新闻侧边栏 - 右侧 */}
      <BreakingSidebar />

      {/* 搜索模态框 */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
}
