import { execFileSync, spawn } from 'child_process';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { eq } from 'drizzle-orm';

import { db } from '../db';
import { configs } from '../db/schema';

const SCHEDULER_ENABLED_KEY = 'scheduler.enabled';
const STATE_DIR = path.join(os.tmpdir(), 'grand-route');
const STATE_FILE = path.join(STATE_DIR, 'scheduler-state.json');
const SCHEDULER_MATCHER = 'src/server/scheduler.ts';

interface SchedulerState {
  pid: number;
  startedAt: string;
  command: string;
}

async function ensureStateDir() {
  await fs.mkdir(STATE_DIR, { recursive: true });
}

async function readState(): Promise<SchedulerState | null> {
  try {
    const content = await fs.readFile(STATE_FILE, 'utf8');
    return JSON.parse(content) as SchedulerState;
  } catch {
    return null;
  }
}

async function writeState(state: SchedulerState) {
  await ensureStateDir();
  await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

async function clearState() {
  try {
    await fs.unlink(STATE_FILE);
  } catch {
    // noop
  }
}

function isProcessRunning(pid: number | null | undefined) {
  if (!pid) {
    return false;
  }

  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function findSchedulerPid() {
  if (process.platform === 'win32') {
    return null;
  }

  try {
    const raw = execFileSync('pgrep', ['-f', SCHEDULER_MATCHER], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    const pids = raw
      .split(/\s+/)
      .map((value) => Number(value))
      .filter((pid) => Number.isFinite(pid) && pid > 0 && pid !== process.pid);

    return pids[0] ?? null;
  } catch {
    return null;
  }
}

async function getConfigValue(key: string) {
  const [row] = await db
    .select({ value: configs.value })
    .from(configs)
    .where(eq(configs.key, key))
    .limit(1);

  return row?.value ?? null;
}

async function setConfigValue(key: string, value: string) {
  await db
    .insert(configs)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: configs.key,
      set: {
        value,
        updatedAt: new Date(),
      },
    });
}

export async function isSchedulerEnabled() {
  const value = await getConfigValue(SCHEDULER_ENABLED_KEY);
  return value !== 'false';
}

export async function setSchedulerEnabled(enabled: boolean) {
  await setConfigValue(SCHEDULER_ENABLED_KEY, enabled ? 'true' : 'false');
}

export async function getSchedulerStatus() {
  const enabled = await isSchedulerEnabled();
  const state = await readState();
  const managedPid = state?.pid ?? null;
  const managedRunning = isProcessRunning(managedPid);
  const detectedPid = managedRunning ? managedPid : findSchedulerPid();

  if (state && !managedRunning && !detectedPid) {
    await clearState();
  }

  return {
    enabled,
    running: Boolean(detectedPid),
    pid: detectedPid,
    startedAt: detectedPid === managedPid ? state?.startedAt ?? null : null,
    source: detectedPid ? (detectedPid === managedPid ? 'managed' : 'detected') : 'none',
  };
}

export async function startSchedulerProcess() {
  const currentStatus = await getSchedulerStatus();
  if (currentStatus.running) {
    return currentStatus;
  }

  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const child = spawn(npmCommand, ['run', 'scheduler'], {
    cwd: process.cwd(),
    env: process.env,
    detached: true,
    stdio: 'ignore',
  });

  child.unref();

  if (!child.pid) {
    throw new Error('无法启动后台调度进程');
  }

  await writeState({
    pid: child.pid,
    startedAt: new Date().toISOString(),
    command: 'npm run scheduler',
  });

  return getSchedulerStatus();
}

export async function resumeScheduler() {
  await setSchedulerEnabled(true);
  const status = await getSchedulerStatus();
  return status.running ? status : startSchedulerProcess();
}

export async function pauseScheduler() {
  await setSchedulerEnabled(false);
  return getSchedulerStatus();
}
