import { createClient, RedisClientType } from 'redis';
import { logger } from './logger';

export const redis: RedisClientType = createClient({
  url: process.env.REDIS_URL,

  socket: {
    connectTimeout: 10000,
    keepAlive: 1,
    reconnectStrategy: retries => {
      const delay = Math.min(retries * 1000, 30000);

      logger.warn({
        event: 'Redis reconnect attempt',
        retries,
        nextRetryInMs: delay,
      });

      return delay;
    },
  },
});

let heartbeatInterval: NodeJS.Timeout | null = null;
let isConnecting = false;
let hasListenersAttached = false;

function startRedisHeartbeat() {
  if (heartbeatInterval) return;

  heartbeatInterval = setInterval(async () => {
    try {
      if (redis.isReady) {
        await redis.ping();
      }
    } catch (err) {
      logger.error(err, { source: 'redis:heartbeat' });
    }
  }, 30000);
}

function attachListeners() {
  if (hasListenersAttached) return;

  hasListenersAttached = true;

  redis.on('connect', () => {
    console.log('Redis TCP connection established');
  });

  redis.on('ready', () => {
    console.log('Redis ready');
  });

  redis.on('reconnecting', () => {
    logger.warn({ event: 'Redis reconnecting' });
  });

  redis.on('end', () => {
    logger.warn({ event: 'Redis connection ended' });
  });

  redis.on('error', err => {
    logger.error({ event: 'Redis client error', error: err });
  });
}

export const connectRedis = async (): Promise<void> => {
  attachListeners();

  if (redis.isOpen) {
    console.log('Redis already connected');
    return;
  }

  if (isConnecting) {
    console.log('Redis connection already in progress');
    return;
  }

  try {
    isConnecting = true;

    await redis.connect();

    console.log('Redis connected!');

    // Start heartbeat ONLY after connection is ready
    startRedisHeartbeat();
  } catch (error) {
    logger.error({ event: 'Failed to connect to Redis', error });

    throw error;
  } finally {
    isConnecting = false;
  }
};

export const disconnectRedis = async (): Promise<void> => {
  try {
    if (redis.isOpen) {
      await redis.quit();

      console.log('Redis disconnected gracefully');
    }
  } catch (error) {
    logger.error({ event: 'Error disconnecting Redis', error });
  }
};
