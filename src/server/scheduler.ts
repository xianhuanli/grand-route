import cron from 'node-cron';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const execAsync = promisify(exec);

console.log('🚀 Grand Route Scheduler Starting...');
console.log('📅 Scheduled Tasks:');
console.log('  - RSS Fetcher: Every 15 minutes');
console.log('  - AI Translator: Every 5 minutes');
console.log('');

// RSS 采集任务 - 每 15 分钟运行一次
cron.schedule('*/15 * * * *', async () => {
    console.log(`\n[${new Date().toISOString()}] 🔄 Running RSS Fetcher...`);
    try {
        const { stdout, stderr } = await execAsync('npx tsx src/server/workers/rss-fetcher.ts');
        console.log(stdout);
        if (stderr) console.error('RSS Fetcher stderr:', stderr);
        console.log('✅ RSS Fetcher completed');
    } catch (error) {
        console.error('❌ RSS Fetcher failed:', error);
    }
});

// AI 翻译任务 - 每 5 分钟运行一次
cron.schedule('*/5 * * * *', async () => {
    console.log(`\n[${new Date().toISOString()}] 🤖 Running AI Translator...`);
    try {
        const { stdout, stderr } = await execAsync('npx tsx src/server/workers/ai-translator.ts');
        console.log(stdout);
        if (stderr) console.error('AI Translator stderr:', stderr);
        console.log('✅ AI Translator completed');
    } catch (error) {
        console.error('❌ AI Translator failed:', error);
    }
});

// 启动时立即运行一次
(async () => {
    console.log('🎬 Running initial tasks...\n');

    console.log('📡 Initial RSS Fetch...');
    try {
        await execAsync('npx tsx src/server/workers/rss-fetcher.ts');
        console.log('✅ Initial RSS fetch completed\n');
    } catch (error) {
        console.error('❌ Initial RSS fetch failed:', error);
    }

    console.log('🤖 Initial AI Translation...');
    try {
        await execAsync('npx tsx src/server/workers/ai-translator.ts');
        console.log('✅ Initial AI translation completed\n');
    } catch (error) {
        console.error('❌ Initial AI translation failed:', error);
    }

    console.log('✨ Scheduler is now running. Press Ctrl+C to stop.\n');
})();

// 优雅退出
process.on('SIGINT', () => {
    console.log('\n\n👋 Scheduler stopping...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n\n👋 Scheduler stopping...');
    process.exit(0);
});
