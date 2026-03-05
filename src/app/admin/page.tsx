'use client';

import { api } from '@/trpc/react';
import { Settings, Power, PowerOff, Plus, Edit, Trash2, Lock, LogOut, Save, X } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';

export default function AdminPage() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [activeTab, setActiveTab] = useState<'sources' | 'categories'>('sources');
    const [editingSource, setEditingSource] = useState<any>(null);
    const [editingCategory, setEditingCategory] = useState<any>(null);
    const [isAddingSource, setIsAddingSource] = useState(false);
    const [isAddingCategory, setIsAddingCategory] = useState(false);

    const { data: stats } = api.admin.getStats.useQuery(undefined, { enabled: isAuthenticated });
    const { data: sources, refetch: refetchSources } = api.admin.getSources.useQuery(undefined, { enabled: isAuthenticated });
    const { data: categories, refetch: refetchCategories } = api.admin.getCategories.useQuery(undefined, { enabled: isAuthenticated });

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
    const addSource = api.admin.addSource.useMutation({ onSuccess: () => { refetchSources(); setIsAddingSource(false); } });
    const updateSource = api.admin.updateSource.useMutation({ onSuccess: () => { refetchSources(); setEditingSource(null); } });
    const deleteSource = api.admin.deleteSource.useMutation({ onSuccess: () => refetchSources() });

    const addCategory = api.admin.addCategory.useMutation({ onSuccess: () => { refetchCategories(); setIsAddingCategory(false); } });
    const updateCategory = api.admin.updateCategory.useMutation({ onSuccess: () => { refetchCategories(); setEditingCategory(null); } });
    const deleteCategory = api.admin.deleteCategory.useMutation({ onSuccess: () => refetchCategories() });

    // 登录界面
    if (!isAuthenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#0A0A0A]">
                <div className="max-w-md w-full p-8 bg-white dark:bg-[#1A1A1A] rounded-lg shadow-lg">
                    <div className="flex items-center justify-center mb-6">
                        <Lock className="w-12 h-12 text-gray-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-center mb-6">管理后台登录</h1>
                    <form onSubmit={(e) => { e.preventDefault(); verifyPassword.mutate({ password }); }}>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="请输入管理员密码"
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg mb-4 bg-white dark:bg-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="submit"
                            disabled={verifyPassword.isPending}
                            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                        >
                            {verifyPassword.isPending ? '验证中...' : '登录'}
                        </button>
                    </form>
                    <Link href="/" className="block text-center mt-4 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                        返回首页
                    </Link>
                </div>
            </div>
        );
    }

    // 按分类分组信源
    const sourcesByCategory = sources?.reduce((acc, source) => {
        const cat = source.category || '未分类';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(source);
        return acc;
    }, {} as Record<string, typeof sources>);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-[#0A0A0A]">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* 头部 */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <Settings className="w-8 h-8" />
                        <h1 className="text-3xl font-bold">管理后台</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <Link href="/" className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-lg transition-colors">
                            返回首页
                        </Link>
                        <button
                            onClick={() => setIsAuthenticated(false)}
                            className="flex items-center gap-2 px-4 py-2 bg-red-100 hover:bg-red-200 dark:bg-red-900/40 dark:hover:bg-red-900/60 text-red-800 dark:text-red-300 rounded-lg transition-colors"
                        >
                            <LogOut className="w-4 h-4" />
                            退出登录
                        </button>
                    </div>
                </div>

                {/* 统计卡片 */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="p-6 bg-white dark:bg-[#1A1A1A] rounded-lg shadow">
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">总信源数</div>
                        <div className="text-3xl font-bold">{stats?.totalSources || 0}</div>
                    </div>
                    <div className="p-6 bg-white dark:bg-[#1A1A1A] rounded-lg shadow">
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">活跃信源</div>
                        <div className="text-3xl font-bold text-green-600">{stats?.activeSources || 0}</div>
                    </div>
                </div>

                {/* 标签页 */}
                <div className="flex gap-2 mb-6">
                    <button
                        onClick={() => setActiveTab('sources')}
                        className={`px-6 py-2 rounded-lg transition-colors ${activeTab === 'sources' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-[#1A1A1A] hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                    >
                        信源管理
                    </button>
                    <button
                        onClick={() => setActiveTab('categories')}
                        className={`px-6 py-2 rounded-lg transition-colors ${activeTab === 'categories' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-[#1A1A1A] hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                    >
                        分类管理
                    </button>
                </div>

                {/* 信源管理 */}
                {activeTab === 'sources' && (
                    <div className="space-y-6">
                        <div className="flex justify-end">
                            <button
                                onClick={() => setIsAddingSource(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                添加信源
                            </button>
                        </div>

                        {/* 添加信源表单 */}
                        {isAddingSource && (
                            <SourceForm
                                onSubmit={(data) => addSource.mutate(data)}
                                onCancel={() => setIsAddingSource(false)}
                                isPending={addSource.isPending}
                            />
                        )}

                        {/* 按分类展示信源 */}
                        {Object.entries(sourcesByCategory || {}).map(([category, categorySources]) => (
                            <div key={category} className="bg-white dark:bg-[#1A1A1A] rounded-lg shadow overflow-hidden">
                                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
                                    <h2 className="text-lg font-semibold">{category} ({categorySources.length})</h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50 dark:bg-gray-900">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">名称</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">RSS URL</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">语言</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">优先级</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">状态</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">操作</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                                            {categorySources.map((source) => (
                                                editingSource?.id === source.id ? (
                                                    <tr key={source.id}>
                                                        <td colSpan={6} className="px-6 py-4">
                                                            <SourceForm
                                                                initialData={source}
                                                                onSubmit={(data) => updateSource.mutate({ id: source.id, ...data })}
                                                                onCancel={() => setEditingSource(null)}
                                                                isPending={updateSource.isPending}
                                                            />
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    <tr key={source.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                                                        <td className="px-6 py-4 text-sm">{source.name}</td>
                                                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                                                            <a href={source.rssUrl} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600">
                                                                {source.rssUrl}
                                                            </a>
                                                        </td>
                                                        <td className="px-6 py-4 text-sm">{source.language}</td>
                                                        <td className="px-6 py-4 text-sm">{source.priority}</td>
                                                        <td className="px-6 py-4">
                                                            <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full ${source.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'}`}>
                                                                {source.isActive ? <Power className="w-3 h-3" /> : <PowerOff className="w-3 h-3" />}
                                                                {source.isActive ? '活跃' : '禁用'}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => toggleSource.mutate({ id: source.id, isActive: !source.isActive })}
                                                                    disabled={toggleSource.isPending}
                                                                    className={`px-3 py-1 text-xs rounded-lg transition-colors ${source.isActive ? 'bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300' : 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/40 dark:text-green-300'} disabled:opacity-50`}
                                                                >
                                                                    {source.isActive ? '禁用' : '启用'}
                                                                </button>
                                                                <button
                                                                    onClick={() => setEditingSource(source)}
                                                                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                                                                >
                                                                    <Edit className="w-4 h-4" />
                                                                </button>
                                                                <button
                                                                    onClick={() => confirm('确定删除此信源？') && deleteSource.mutate({ id: source.id })}
                                                                    className="p-1 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 rounded"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* 分类管理 */}
                {activeTab === 'categories' && (
                    <div className="space-y-6">
                        <div className="flex justify-end">
                            <button
                                onClick={() => setIsAddingCategory(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                            >
                                <Plus className="w-4 h-4" />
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

                        <div className="bg-white dark:bg-[#1A1A1A] rounded-lg shadow overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-900">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">名称</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Slug</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">图标</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">颜色</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">排序</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                                    {categories?.map((category) => (
                                        editingCategory?.id === category.id ? (
                                            <tr key={category.id}>
                                                <td colSpan={6} className="px-6 py-4">
                                                    <CategoryForm
                                                        initialData={category}
                                                        onSubmit={(data) => updateCategory.mutate({ id: category.id, ...data })}
                                                        onCancel={() => setEditingCategory(null)}
                                                        isPending={updateCategory.isPending}
                                                    />
                                                </td>
                                            </tr>
                                        ) : (
                                            <tr key={category.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                                                <td className="px-6 py-4 text-sm">{category.name}</td>
                                                <td className="px-6 py-4 text-sm text-gray-500">{category.slug}</td>
                                                <td className="px-6 py-4 text-2xl">{category.icon}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 rounded" style={{ backgroundColor: category.color || '#3B82F6' }}></div>
                                                        <span className="text-sm text-gray-500">{category.color}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm">{category.sortOrder}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => setEditingCategory(category)}
                                                            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => confirm('确定删除此分类？') && deleteCategory.mutate({ id: category.id })}
                                                            className="p-1 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 rounded"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// 信源表单组件
interface SourceFormData {
    name: string;
    rssUrl: string;
    language: string;
    category: string;
    priority: "P0" | "P1" | "P2" | "P3";
    pollInterval: number;
    isActive: boolean;
}

interface SourceFormProps {
    initialData?: Partial<SourceFormData> | any;
    onSubmit: (data: SourceFormData) => void;
    onCancel: () => void;
    isPending: boolean;
}

function SourceForm({ initialData, onSubmit, onCancel, isPending }: SourceFormProps) {
    const [formData, setFormData] = useState(initialData || {
        name: '',
        rssUrl: '',
        language: 'zh',
        category: 'AI',
        priority: 'P1',
        pollInterval: 900,
        isActive: true,
    });

    return (
        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
            <div className="grid grid-cols-2 gap-4 mb-4">
                <input
                    type="text"
                    placeholder="信源名称"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
                <input
                    type="text"
                    placeholder="RSS URL"
                    value={formData.rssUrl}
                    onChange={(e) => setFormData({ ...formData, rssUrl: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
                <select
                    value={formData.language}
                    onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                >
                    <option value="zh">中文</option>
                    <option value="en">英文</option>
                </select>
                <input
                    type="text"
                    placeholder="分类"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
                <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                >
                    <option value="P0">P0 (每5分钟)</option>
                    <option value="P1">P1 (每15分钟)</option>
                    <option value="P2">P2 (每小时)</option>
                    <option value="P3">P3 (每天)</option>
                </select>
                <input
                    type="number"
                    placeholder="轮询间隔(秒)"
                    value={formData.pollInterval}
                    onChange={(e) => setFormData({ ...formData, pollInterval: parseInt(e.target.value) })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={() => onSubmit(formData)}
                    disabled={isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
                >
                    <Save className="w-4 h-4" />
                    保存
                </button>
                <button
                    onClick={onCancel}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg"
                >
                    <X className="w-4 h-4" />
                    取消
                </button>
            </div>
        </div>
    );
}

// 分类表单组件
interface CategoryFormData {
    name: string;
    slug: string;
    icon: string;
    color: string;
    sortOrder: number;
}

interface CategoryFormProps {
    initialData?: Partial<CategoryFormData> | any;
    onSubmit: (data: CategoryFormData) => void;
    onCancel: () => void;
    isPending: boolean;
}

function CategoryForm({ initialData, onSubmit, onCancel, isPending }: CategoryFormProps) {
    const [formData, setFormData] = useState(initialData || {
        name: '',
        slug: '',
        icon: '🏷️',
        color: '#3B82F6',
        sortOrder: 1,
    });

    return (
        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
            <div className="grid grid-cols-2 gap-4 mb-4">
                <input
                    type="text"
                    placeholder="分类名称"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
                <input
                    type="text"
                    placeholder="Slug (英文标识)"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
                <input
                    type="text"
                    placeholder="图标 (emoji)"
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
                <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
                <input
                    type="number"
                    placeholder="排序"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-[#0A0A0A]"
                />
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={() => onSubmit(formData)}
                    disabled={isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
                >
                    <Save className="w-4 h-4" />
                    保存
                </button>
                <button
                    onClick={onCancel}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg"
                >
                    <X className="w-4 h-4" />
                    取消
                </button>
            </div>
        </div>
    );
}
