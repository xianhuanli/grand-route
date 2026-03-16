'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Activity,
  FolderTree,
  Lock,
  LogOut,
  PauseCircle,
  PlayCircle,
  Plus,
  Radio,
  Rss,
  Save,
  Settings2,
  Sparkles,
  Trash2,
  Pencil,
  X,
} from 'lucide-react';

import { APP_NAME, APP_VERSION_LABEL } from '@/lib/app-config';
import { api } from '@/trpc/react';

type ActiveTab = 'sources' | 'categories';

type SourceRecord = {
  id: number;
  name: string;
  rssUrl: string;
  language: string | null;
  category: string | null;
  priority: string | null;
  pollInterval: number | null;
  isActive: boolean | null;
};

type CategoryRecord = {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
  sortOrder: number | null;
};

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<ActiveTab>('sources');
  const [editingSource, setEditingSource] = useState<SourceRecord | null>(null);
  const [editingCategory, setEditingCategory] = useState<CategoryRecord | null>(null);
  const [isAddingSource, setIsAddingSource] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  const { data: stats } = api.admin.getStats.useQuery(undefined, { enabled: isAuthenticated });
  const { data: sources, refetch: refetchSources } = api.admin.getSources.useQuery(undefined, { enabled: isAuthenticated });
  const { data: categories, refetch: refetchCategories } = api.admin.getCategories.useQuery(undefined, { enabled: isAuthenticated });
  const { data: workerStatus, refetch: refetchWorkerStatus } = api.admin.getWorkerStatus.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 15_000,
  });

  const verifyPassword = api.admin.verifyPassword.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        setIsAuthenticated(true);
        setPassword('');
      } else {
        alert('密码错误');
      }
    },
  });

  const toggleSource = api.admin.toggleSource.useMutation({ onSuccess: () => refetchSources() });
  const addSource = api.admin.addSource.useMutation({
    onSuccess: () => {
      refetchSources();
      setIsAddingSource(false);
    },
  });
  const updateSource = api.admin.updateSource.useMutation({
    onSuccess: () => {
      refetchSources();
      setEditingSource(null);
    },
  });
  const deleteSource = api.admin.deleteSource.useMutation({ onSuccess: () => refetchSources() });

  const addCategory = api.admin.addCategory.useMutation({
    onSuccess: () => {
      refetchCategories();
      setIsAddingCategory(false);
    },
  });
  const updateCategory = api.admin.updateCategory.useMutation({
    onSuccess: () => {
      refetchCategories();
      setEditingCategory(null);
    },
  });
  const deleteCategory = api.admin.deleteCategory.useMutation({ onSuccess: () => refetchCategories() });

  const startWorker = api.admin.startWorker.useMutation({ onSuccess: () => refetchWorkerStatus() });
  const pauseWorker = api.admin.pauseWorker.useMutation({ onSuccess: () => refetchWorkerStatus() });

  const sourcesByCategory = useMemo(() => {
    return (sources ?? []).reduce((acc, source) => {
      const category = source.category || '未分类';
      acc[category] ??= [];
      acc[category].push(source);
      return acc;
    }, {} as Record<string, SourceRecord[]>);
  }, [sources]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex min-h-[80vh] max-w-md items-center justify-center">
          <div className="w-full rounded-[32px] border border-white/60 bg-white/90 p-8 shadow-[0_24px_100px_-35px_rgba(15,23,42,0.45)] backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <Sparkles className="h-3.5 w-3.5" />
              {APP_NAME} {APP_VERSION_LABEL} 管理后台
            </div>
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-semibold text-slate-950 dark:text-white">后台登录</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">登录后可管理信源、分类，以及控制后台调度程序的启动与暂停。</p>

            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                verifyPassword.mutate({ password });
              }}
            >
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="请输入管理员密码"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-950/70 dark:focus:border-sky-500/50 dark:focus:ring-sky-500/10"
              />
              <button
                type="submit"
                disabled={verifyPassword.isPending}
                className="w-full rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                {verifyPassword.isPending ? '验证中...' : '登录管理后台'}
              </button>
            </form>

            <Link href="/" className="mt-5 inline-flex text-sm text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
              返回首页
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="overflow-hidden rounded-[36px] border border-white/60 bg-white/85 p-6 shadow-[0_24px_100px_-35px_rgba(15,23,42,0.45)] backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-sky-50/90 px-4 py-1.5 text-xs font-semibold tracking-[0.18em] text-sky-700 uppercase dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
                <Settings2 className="h-3.5 w-3.5" />
                Admin Console {APP_VERSION_LABEL}
              </div>
              <h1 className="text-4xl font-semibold tracking-tight text-slate-950 dark:text-white">系统控制台</h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-400">
                在这里统一管理信源、分类与后台任务。顶部的“启动 / 暂停”会直接控制调度器状态；部署到云服务器后，建议配合 PM2 常驻运行并自动拉起。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/" className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:border-sky-500/40 dark:hover:text-sky-300">
                返回首页
              </Link>
              <button
                onClick={() => setIsAuthenticated(false)}
                className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-500"
              >
                <LogOut className="h-4 w-4" />
                退出登录
              </button>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-4">
          <StatCard icon={<Radio className="h-5 w-5" />} label="信源总数" value={stats?.totalSources ?? 0} hint="已接入 RSS / RSSHub" />
          <StatCard icon={<Activity className="h-5 w-5" />} label="启用信源" value={stats?.activeSources ?? 0} hint="参与自动采集" />
          <StatCard icon={<FolderTree className="h-5 w-5" />} label="分类数量" value={stats?.totalCategories ?? categories?.length ?? 0} hint="前台分类筛选" />
          <StatCard icon={<Sparkles className="h-5 w-5" />} label="已分析文章" value={stats?.analyzedArticles ?? 0} hint="可参与时间线和重磅排序" />
        </section>

        <section className="rounded-[32px] border border-white/60 bg-white/85 p-5 shadow-[0_16px_80px_-36px_rgba(15,23,42,0.45)] backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                <Rss className="h-3.5 w-3.5" />
                后台程序控制
              </div>
              <h2 className="text-2xl font-semibold text-slate-950 dark:text-white">后台调度状态</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                浏览器关闭后任务仍可继续运行；若要在机器重启后自动恢复，请按 README 中的 PM2 常驻方案部署。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <StatusPill active={workerStatus?.running}>进程{workerStatus?.running ? '运行中' : '未运行'}</StatusPill>
              <StatusPill active={workerStatus?.enabled}>调度{workerStatus?.enabled ? '已启用' : '已暂停'}</StatusPill>
              {workerStatus?.pid && <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900/70">PID {workerStatus.pid}</span>}
              {workerStatus?.source === 'detected' && <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900/70">外部进程接管</span>}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() => startWorker.mutate()}
              disabled={startWorker.isPending}
              className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
            >
              <PlayCircle className="h-4 w-4" />
              {workerStatus?.running && workerStatus?.enabled ? '保持运行' : '启动 / 恢复'}
            </button>
            <button
              onClick={() => pauseWorker.mutate()}
              disabled={pauseWorker.isPending}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-amber-300 hover:text-amber-600 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:border-amber-500/40 dark:hover:text-amber-300"
            >
              <PauseCircle className="h-4 w-4" />
              暂停调度
            </button>
            <button
              onClick={() => refetchWorkerStatus()}
              className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
            >
              刷新状态
            </button>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('sources')}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              activeTab === 'sources'
                ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                : 'border border-slate-200 bg-white/85 text-slate-600 hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300'
            }`}
          >
            信源管理
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              activeTab === 'categories'
                ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                : 'border border-slate-200 bg-white/85 text-slate-600 hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300'
            }`}
          >
            分类管理
          </button>
        </div>

        {activeTab === 'sources' ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-white/60 bg-white/85 p-5 backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88">
              <div>
                <h2 className="text-xl font-semibold text-slate-950 dark:text-white">信源管理</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">按分类查看和维护 RSS 源，支持启用、停用、编辑和新增。</p>
              </div>
              <button
                onClick={() => setIsAddingSource(true)}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" />
                添加信源
              </button>
            </div>

            {isAddingSource && (
              <SourceForm
                onSubmit={(data) => addSource.mutate(data)}
                onCancel={() => setIsAddingSource(false)}
                isPending={addSource.isPending}
              />
            )}

            {Object.entries(sourcesByCategory).map(([category, items]) => (
              <section key={category} className="rounded-[28px] border border-white/60 bg-white/85 p-5 backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{category}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{items.length} 个信源</p>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  {items.map((source) => (
                    <div key={source.id} className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-950/55">
                      {editingSource?.id === source.id ? (
                        <SourceForm
                          initialData={source}
                          onSubmit={(data) => updateSource.mutate({ id: source.id, ...data })}
                          onCancel={() => setEditingSource(null)}
                          isPending={updateSource.isPending}
                        />
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h4 className="text-base font-semibold text-slate-950 dark:text-slate-100">{source.name}</h4>
                              <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{source.rssUrl}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setEditingSource(source)}
                                className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:text-slate-400 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => confirm('确定删除此信源？') && deleteSource.mutate({ id: source.id })}
                                className="rounded-full border border-red-200 p-2 text-red-500 transition hover:bg-red-50 dark:border-red-500/20 dark:hover:bg-red-500/10"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900/70">语言 {source.language}</span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900/70">优先级 {source.priority}</span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900/70">轮询 {source.pollInterval}s</span>
                            <span className={`rounded-full px-3 py-1 ${source.isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-900/70 dark:text-slate-400'}`}>
                              {source.isActive ? '已启用' : '已停用'}
                            </span>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              onClick={() => toggleSource.mutate({ id: source.id, isActive: !source.isActive })}
                              className={`rounded-full px-4 py-2 text-sm font-medium transition ${source.isActive ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20' : 'bg-emerald-600 text-white hover:bg-emerald-500'}`}
                            >
                              {source.isActive ? '暂停采集' : '恢复采集'}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </section>
        ) : (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-white/60 bg-white/85 p-5 backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88">
              <div>
                <h2 className="text-xl font-semibold text-slate-950 dark:text-white">分类管理</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">维护前台分类标签、颜色和排序。</p>
              </div>
              <button
                onClick={() => setIsAddingCategory(true)}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" />
                添加分类
              </button>
            </div>

            {isAddingCategory && (
              <CategoryForm
                onSubmit={(data) => addCategory.mutate(data)}
                onCancel={() => setIsAddingCategory(false)}
                isPending={addCategory.isPending}
              />
            )}

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {categories?.map((category) => (
                <div key={category.id} className="rounded-[28px] border border-white/60 bg-white/85 p-5 backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88">
                  {editingCategory?.id === category.id ? (
                    <CategoryForm
                      initialData={category}
                      onSubmit={(data) => updateCategory.mutate({ id: category.id, ...data })}
                      onCancel={() => setEditingCategory(null)}
                      isPending={updateCategory.isPending}
                    />
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-3xl">{category.icon}</div>
                          <h3 className="mt-3 text-lg font-semibold text-slate-950 dark:text-white">{category.name}</h3>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">/{category.slug}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditingCategory(category)}
                            className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-sky-300 hover:text-sky-600 dark:border-slate-800 dark:text-slate-400 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => confirm('确定删除此分类？') && deleteCategory.mutate({ id: category.id })}
                            className="rounded-full border border-red-200 p-2 text-red-500 transition hover:bg-red-50 dark:border-red-500/20 dark:hover:bg-red-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                        <div className="h-8 w-8 rounded-xl border border-white/60" style={{ backgroundColor: category.color || '#0ea5e9' }} />
                        <span>{category.color || '#0ea5e9'}</span>
                        <span>排序 {category.sortOrder}</span>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: number; hint: string }) {
  return (
    <div className="rounded-[28px] border border-white/60 bg-white/85 p-5 shadow-[0_16px_80px_-36px_rgba(15,23,42,0.45)] backdrop-blur dark:border-slate-800/80 dark:bg-[#07111f]/88">
      <div className="flex items-center justify-between gap-3">
        <div className="rounded-2xl bg-slate-100 p-3 text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">{icon}</div>
        <div className="text-right">
          <div className="text-3xl font-semibold text-slate-950 dark:text-white">{value}</div>
        </div>
      </div>
      <div className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-200">{label}</div>
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</div>
    </div>
  );
}

function StatusPill({ active, children }: { active?: boolean; children: React.ReactNode }) {
  return (
    <span className={`rounded-full px-3 py-1 ${active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-900/70 dark:text-slate-400'}`}>
      {children}
    </span>
  );
}

interface SourceFormData {
  name: string;
  rssUrl: string;
  language: string;
  category: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  pollInterval: number;
  isActive: boolean;
}

function SourceForm({
  initialData,
  onSubmit,
  onCancel,
  isPending,
}: {
  initialData?: Partial<SourceRecord>;
  onSubmit: (data: SourceFormData) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [formData, setFormData] = useState<SourceFormData>({
    name: initialData?.name || '',
    rssUrl: initialData?.rssUrl || '',
    language: initialData?.language || 'zh',
    category: initialData?.category || 'AI',
    priority: (initialData?.priority as SourceFormData['priority']) || 'P1',
    pollInterval: initialData?.pollInterval || 900,
    isActive: initialData?.isActive ?? true,
  });

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="grid gap-3 md:grid-cols-2">
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" placeholder="信源名称" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" placeholder="RSS URL" value={formData.rssUrl} onChange={(event) => setFormData({ ...formData, rssUrl: event.target.value })} />
        <select className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" value={formData.language} onChange={(event) => setFormData({ ...formData, language: event.target.value })}>
          <option value="zh">中文</option>
          <option value="en">英文</option>
        </select>
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" placeholder="分类" value={formData.category} onChange={(event) => setFormData({ ...formData, category: event.target.value })} />
        <select className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" value={formData.priority} onChange={(event) => setFormData({ ...formData, priority: event.target.value as SourceFormData['priority'] })}>
          <option value="P0">P0（5 分钟）</option>
          <option value="P1">P1（15 分钟）</option>
          <option value="P2">P2（每小时）</option>
          <option value="P3">P3（每天）</option>
        </select>
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" type="number" placeholder="轮询间隔（秒）" value={formData.pollInterval} onChange={(event) => setFormData({ ...formData, pollInterval: Number(event.target.value) || 0 })} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => onSubmit(formData)} disabled={isPending} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Save className="h-4 w-4" />保存</button>
        <button onClick={onCancel} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200"><X className="h-4 w-4" />取消</button>
      </div>
    </div>
  );
}

interface CategoryFormData {
  name: string;
  slug: string;
  icon: string;
  color: string;
  sortOrder: number;
}

function CategoryForm({
  initialData,
  onSubmit,
  onCancel,
  isPending,
}: {
  initialData?: Partial<CategoryRecord>;
  onSubmit: (data: CategoryFormData) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [formData, setFormData] = useState<CategoryFormData>({
    name: initialData?.name || '',
    slug: initialData?.slug || '',
    icon: initialData?.icon || '🧭',
    color: initialData?.color || '#0ea5e9',
    sortOrder: initialData?.sortOrder || 0,
  });

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="grid gap-3 md:grid-cols-2">
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" placeholder="分类名称" value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" placeholder="slug" value={formData.slug} onChange={(event) => setFormData({ ...formData, slug: event.target.value })} />
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" placeholder="图标" value={formData.icon} onChange={(event) => setFormData({ ...formData, icon: event.target.value })} />
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70" placeholder="颜色" value={formData.color} onChange={(event) => setFormData({ ...formData, color: event.target.value })} />
        <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950/70 md:col-span-2" type="number" placeholder="排序" value={formData.sortOrder} onChange={(event) => setFormData({ ...formData, sortOrder: Number(event.target.value) || 0 })} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => onSubmit(formData)} disabled={isPending} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Save className="h-4 w-4" />保存</button>
        <button onClick={onCancel} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200"><X className="h-4 w-4" />取消</button>
      </div>
    </div>
  );
}
