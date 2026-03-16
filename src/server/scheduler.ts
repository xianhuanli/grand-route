import { exec } from 'child_process';
import cron from 'node-cron';
import * as dotenv from 'dotenv';
import { promisify } from 'util';

import { isSchedulerEnabled } from './runtime/scheduler-control';

dotenv.config({ path: '.env.local' });

const execAsync = promisify(exec);
const jobState = {
  fetcher: false,
  translator: false,
};

async function runTask(label: string, command: string, key: keyof typeof jobState) {
  if (jobState[key]) {
    console.log(`[${new Date().toISOString()}] ⏭️  Skipping ${label}; previous run still in progress.`);
    return;
  }

  jobState[key] = true;

  try {
    console.log(`\n[${new Date().toISOString()}] ${label} started...`);
    const { stdout, stderr } = await execAsync(command);
    if (stdout) console.log(stdout);
    if (stderr) console.error(`${label} stderr:`, stderr);
    console.log(`✅ ${label} completed`);
  } catch (error) {
    console.error(`❌ ${label} failed:`, error);
  } finally {
    jobState[key] = false;
  }
}

async function runTaskIfEnabled(label: string, command: string, key: keyof typeof jobState) {
  const enabled = await isSchedulerEnabled();
  if (!enabled) {
    console.log(`[${new Date().toISOString()}] ⏸️  Scheduler paused; skipping ${label}.`);
    return;
  }

  await runTask(label, command, key);
}

console.log('🚀 Grand Route Scheduler Starting...');
console.log('📅 Scheduled Tasks:');
console.log('  - RSS Fetcher: Every 5 minutes (respects per-source pollInterval)');
console.log('  - AI Translator: Every 5 minutes');
console.log('');

cron.schedule('*/5 * * * *', async () => {
  await runTaskIfEnabled(
    '🔄 RSS Fetcher',
    'FORCE_ALL_SOURCES=0 FETCHER_TICK_SECONDS=300 npx tsx src/server/workers/rss-fetcher.ts',
    'fetcher'
  );
});

cron.schedule('*/5 * * * *', async () => {
  await runTaskIfEnabled('🤖 AI Translator', 'npx tsx src/server/workers/ai-translator.ts', 'translator');
});

(async () => {
  console.log('🎬 Running initial tasks...\n');

  const enabled = await isSchedulerEnabled();
  if (!enabled) {
    console.log('⏸️ Scheduler is currently paused. Waiting for admin resume command.\n');
    return;
  }

  await runTask(
    '📡 Initial RSS Fetch',
    'FORCE_ALL_SOURCES=1 npx tsx src/server/workers/rss-fetcher.ts',
    'fetcher'
  );
  console.log('');

  await runTask('🤖 Initial AI Translation', 'npx tsx src/server/workers/ai-translator.ts', 'translator');
  console.log('');

  console.log('✨ Scheduler is now running. Press Ctrl+C to stop.\n');
})();

process.on('SIGINT', () => {
  console.log('\n\n👋 Scheduler stopping...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n👋 Scheduler stopping...');
  process.exit(0);
});
