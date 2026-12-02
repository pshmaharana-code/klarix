import { Queue } from 'bullmq';
import { loadConfig } from '../lib/config.js';

const REDIS_URL = loadConfig().redisUrl;

function buildRedisConnection(redisUrl) {
  const parsed = new URL(redisUrl);
  const opts = {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };

  if (parsed.username) {
    opts.username = decodeURIComponent(parsed.username);
  }
  if (parsed.password) {
    opts.password = decodeURIComponent(parsed.password);
  }

  const dbSegment = parsed.pathname?.replace('/', '').trim();
  if (dbSegment && /^\d+$/.test(dbSegment)) {
    opts.db = Number(dbSegment);
  }

  if (parsed.protocol === 'rediss:') {
    opts.tls = {};
  }

  return opts;
}

const connection = buildRedisConnection(REDIS_URL);

// Create the main jobs queue
const jobsQueue = new Queue('klarix-sync', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 30000, // 30s, 60s, 120s to respect API rate limits
    },
    // PostgreSQL holds durable job history; keep Redis memory lean for cloud tiers
    removeOnComplete: { age: 3600, count: 200 },
    removeOnFail: { age: 86400, count: 200 },
  }
});

// Graceful shutdown handling
process.on('SIGTERM', async () => {
  await jobsQueue.close();
});

export {
  jobsQueue,
  connection
};