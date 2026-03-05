import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { categories, sources } from './schema';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle({ client: sql });

async function main() {
    console.log('Seeding database...');

    // 1. 预置分类
    await db.insert(categories).values([
        { name: 'AI', slug: 'ai', icon: '🤖', color: '#8B5CF6', sortOrder: 1 },
        { name: '芯片', slug: 'chip', icon: '🔧', color: '#EF4444', sortOrder: 2 },
        { name: '机器人', slug: 'robot', icon: '🦾', color: '#10B981', sortOrder: 3 },
        { name: '航天', slug: 'aerospace', icon: '🚀', color: '#3B82F6', sortOrder: 4 },
        { name: '顶刊科研', slug: 'research', icon: '📚', color: '#F59E0B', sortOrder: 5 },
        { name: '学术话题', slug: 'academic', icon: '🎓', color: '#6366F1', sortOrder: 6 },
        { name: '生物医学', slug: 'biomedical', icon: '🧬', color: '#EC4899', sortOrder: 7 },
        { name: '其他', slug: 'other', icon: '📰', color: '#6B7280', sortOrder: 8 },
    ]).onConflictDoNothing();
    console.log('✅ Categories seeded');

    // 2. 预置核心信源
    await db.insert(sources).values([
        // === P0 核心信源（每5分钟轮询）===
        {
            name: '36氪',
            rssUrl: 'https://36kr.com/feed',
            language: 'zh',
            category: 'AI',
            priority: 'P0',
            pollInterval: 300,
            isActive: true
        },
        {
            name: 'TechCrunch',
            rssUrl: 'https://techcrunch.com/feed/',
            language: 'en',
            category: '全部',
            priority: 'P0',
            pollInterval: 300,
            isActive: true
        },
        {
            name: '量子位',
            rssUrl: 'https://www.qbitai.com/feed',
            language: 'zh',
            category: 'AI',
            priority: 'P0',
            pollInterval: 300,
            isActive: true
        },
        {
            name: 'Hacker News (AI)',
            rssUrl: 'https://hnrss.org/frontpage?q=AI+OR+LLM+OR+GPT+OR+robot',
            language: 'en',
            category: 'AI',
            priority: 'P0',
            pollInterval: 300,
            isActive: true
        },
        {
            name: 'The Verge',
            rssUrl: 'https://www.theverge.com/rss/index.xml',
            language: 'en',
            category: '全部',
            priority: 'P0',
            pollInterval: 300,
            isActive: true
        },
        {
            name: '纽约时报·科技',
            nameEn: 'NYT Technology',
            rssUrl: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml',
            language: 'en',
            category: '全部',
            priority: 'P0',
            pollInterval: 300,
            isActive: true
        },

        // === P1 重要信源（每15分钟轮询）===
        {
            name: 'WIRED',
            rssUrl: 'https://www.wired.com/feed/rss',
            language: 'en',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'Ars Technica',
            rssUrl: 'https://feeds.arstechnica.com/arstechnica/index',
            language: 'en',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'BBC·科技',
            nameEn: 'BBC Technology',
            rssUrl: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
            language: 'en',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: '卫报·科技',
            nameEn: 'The Guardian Technology',
            rssUrl: 'https://www.theguardian.com/technology/rss',
            language: 'en',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'MIT Technology Review',
            rssUrl: 'https://www.technologyreview.com/feed/',
            language: 'en',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'SpaceNews',
            rssUrl: 'https://spacenews.com/feed/',
            language: 'en',
            category: '航天',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'STAT News',
            rssUrl: 'https://www.statnews.com/feed/',
            language: 'en',
            category: '生物医学',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },

        // === P2 补充信源（每小时轮询）===
        {
            name: 'Nature',
            rssUrl: 'https://www.nature.com/nature.rss',
            language: 'en',
            category: '顶刊科研',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Science News',
            rssUrl: 'https://www.science.org/rss/news_current.xml',
            language: 'en',
            category: '顶刊科研',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Cell',
            rssUrl: 'https://www.cell.com/cell/current.rss',
            language: 'en',
            category: '生物医学',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'ScienceDaily',
            rssUrl: 'https://www.sciencedaily.com/rss/all.xml',
            language: 'en',
            category: '顶刊科研',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'arXiv cs.AI',
            rssUrl: 'https://rss.arxiv.org/rss/cs.AI',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'arXiv cs.CL (NLP)',
            rssUrl: 'https://rss.arxiv.org/rss/cs.CL',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'arXiv cs.CV (视觉)',
            rssUrl: 'https://rss.arxiv.org/rss/cs.CV',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'arXiv cs.RO (机器人)',
            rssUrl: 'https://rss.arxiv.org/rss/cs.RO',
            language: 'en',
            category: '机器人',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'OpenAI Blog',
            rssUrl: 'https://openai.com/blog/rss.xml',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'Google AI Blog',
            rssUrl: 'https://blog.google/technology/ai/rss/',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'IEEE Spectrum',
            rssUrl: 'https://spectrum.ieee.org/feeds/feed.rss',
            language: 'en',
            category: '机器人',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Semiconductor Engineering',
            rssUrl: 'https://semiengineering.com/feed/',
            language: 'en',
            category: '芯片',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },

        // === 待验证信源（逐步启用）===
        {
            name: 'Anthropic News',
            rssUrl: 'https://www.anthropic.com/rss.xml',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'DeepMind Blog',
            rssUrl: 'https://deepmind.google/blog/rss.xml',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'Meta AI Blog',
            rssUrl: 'https://ai.meta.com/blog/rss/',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'Hugging Face Blog',
            rssUrl: 'https://huggingface.co/blog/feed.xml',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Tom\'s Hardware',
            rssUrl: 'https://www.tomshardware.com/feeds/all',
            language: 'en',
            category: '芯片',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'NVIDIA Blog',
            rssUrl: 'https://blogs.nvidia.com/feed/',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'The Robot Report',
            rssUrl: 'https://www.therobotreport.com/feed/',
            language: 'en',
            category: '机器人',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Robotics Business Review',
            rssUrl: 'https://www.roboticsbusinessreview.com/feed/',
            language: 'en',
            category: '机器人',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'NASA 新闻',
            nameEn: 'NASA News',
            rssUrl: 'https://www.nasa.gov/news-release/feed/',
            language: 'en',
            category: '航天',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'Ars Technica·航天',
            nameEn: 'Ars Technica Space',
            rssUrl: 'https://feeds.arstechnica.com/arstechnica/science',
            language: 'en',
            category: '航天',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Nature Machine Intelligence',
            rssUrl: 'https://www.nature.com/natmachintell.rss',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Nature Biotechnology',
            rssUrl: 'https://www.nature.com/nbt.rss',
            language: 'en',
            category: '生物医学',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Phys.org',
            rssUrl: 'https://phys.org/rss-feed/',
            language: 'en',
            category: '顶刊科研',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'The Lancet',
            rssUrl: 'https://www.thelancet.com/rssfeed/lancet_current.xml',
            language: 'en',
            category: '生物医学',
            priority: 'P3',
            pollInterval: 86400,
            isActive: true
        },
        {
            name: 'NEJM',
            rssUrl: 'https://www.nejm.org/action/showFeed?type=etoc&feed=rss&jc=nejm',
            language: 'en',
            category: '生物医学',
            priority: 'P3',
            pollInterval: 86400,
            isActive: true
        },
        {
            name: 'Endpoints News',
            rssUrl: 'https://endpts.com/feed/',
            language: 'en',
            category: '生物医学',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Microsoft Research Blog',
            rssUrl: 'https://www.microsoft.com/en-us/research/feed/',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Apple Machine Learning',
            rssUrl: 'https://machinelearning.apple.com/rss.xml',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: 'Boston Dynamics Blog',
            rssUrl: 'https://bostondynamics.com/blog/feed/',
            language: 'en',
            category: '机器人',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true
        },
        {
            name: '纽约时报·科学',
            nameEn: 'NYT Science',
            rssUrl: 'https://rss.nytimes.com/services/xml/rss/nyt/Science.xml',
            language: 'en',
            category: '顶刊科研',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: 'BBC·科学与环境',
            nameEn: 'BBC Science & Environment',
            rssUrl: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
            language: 'en',
            category: '顶刊科研',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },
        {
            name: '卫报·科学',
            nameEn: 'The Guardian Science',
            rssUrl: 'https://www.theguardian.com/science/rss',
            language: 'en',
            category: '顶刊科研',
            priority: 'P1',
            pollInterval: 900,
            isActive: true
        },

        // === RSSHub 信源（使用公共实例 rsshub.app）===
        {
            name: '机器之心',
            rssUrl: 'https://rsshub.app/jiqizhixin/posts',
            language: 'zh',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: '晚点LatePost',
            rssUrl: 'https://rsshub.app/latepost',
            language: 'zh',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: '澎湃新闻·科技',
            rssUrl: 'https://rsshub.app/thepaper/channel/25950',
            language: 'zh',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Reddit r/MachineLearning',
            rssUrl: 'https://rsshub.app/reddit/subreddit/MachineLearning',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Reddit r/singularity',
            rssUrl: 'https://rsshub.app/reddit/subreddit/singularity',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Product Hunt·AI',
            rssUrl: 'https://rsshub.app/producthunt/today',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Sam Altman (X)',
            nameEn: 'Sam Altman',
            rssUrl: 'https://rsshub.app/twitter/user/sama',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Elon Musk (X)',
            nameEn: 'Elon Musk',
            rssUrl: 'https://rsshub.app/twitter/user/elonmusk',
            language: 'en',
            category: '全部',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Andrej Karpathy (X)',
            nameEn: 'Andrej Karpathy',
            rssUrl: 'https://rsshub.app/twitter/user/karpathy',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Jim Fan (X)',
            nameEn: 'Jim Fan',
            rssUrl: 'https://rsshub.app/twitter/user/DrJimFan',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Yann LeCun (X)',
            nameEn: 'Yann LeCun',
            rssUrl: 'https://rsshub.app/twitter/user/ylecun',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: '李飞飞 (X)',
            nameEn: 'Fei-Fei Li',
            rssUrl: 'https://rsshub.app/twitter/user/drfeifei',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: '黄仁勋 NVIDIA (X)',
            nameEn: 'NVIDIA',
            rssUrl: 'https://rsshub.app/twitter/user/nvidia',
            language: 'en',
            category: 'AI',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'SpaceX (X)',
            rssUrl: 'https://rsshub.app/twitter/user/SpaceX',
            language: 'en',
            category: '航天',
            priority: 'P1',
            pollInterval: 900,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Demis Hassabis (X)',
            nameEn: 'Demis Hassabis',
            rssUrl: 'https://rsshub.app/twitter/user/demishassabis',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Dario Amodei (X)',
            nameEn: 'Dario Amodei',
            rssUrl: 'https://rsshub.app/twitter/user/DarioAmodei',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'François Chollet (X)',
            nameEn: 'François Chollet',
            rssUrl: 'https://rsshub.app/twitter/user/fchollet',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        },
        {
            name: 'Simon Willison (X)',
            nameEn: 'Simon Willison',
            rssUrl: 'https://rsshub.app/twitter/user/simonw',
            language: 'en',
            category: 'AI',
            priority: 'P2',
            pollInterval: 3600,
            isActive: true,
            sourceType: 'rsshub'
        }
    ]).onConflictDoNothing();
    console.log('✅ Sources seeded');

    console.log('Done!');
}

main().catch(console.error);
