import { redis } from '../../redis-client';
import { logger } from '../../logger';
import { limitModel } from './limit.model';
import {
  GetBranchLimitInput,
  GetMonthlyApprovedSumInput,
  BranchLimitRecord,
} from './limit-types';

export const limitService = {
  getBranchLimit: async ({
    branch,
    clientId,
  }: GetBranchLimitInput): Promise<BranchLimitRecord | null> => {
    const cacheKey = `branch_limit:${clientId}:${branch}`;

    try {
      if (redis.isReady) {
        const cached = await redis.get(cacheKey);
        if (cached !== null) {
          return JSON.parse(cached);
        }
      }
    } catch (error) {
      logger.error(error, {
        service: 'limitService:getBranchLimit:cacheGet',
        clientId,
        branch,
      });
    }

    const record = await limitModel.getBranchLimit({ branch, clientId });

    if (record) {
      try {
        if (redis.isReady) {
          await redis.set(cacheKey, JSON.stringify(record), { EX: 3600 });
        }
      } catch (error) {
        logger.error(error, {
          service: 'limitService:getBranchLimit:cacheSet',
          clientId,
          branch,
        });
      }
    }

    return record;
  },

  getMonthlyApprovedSum: async ({
    branch,
    clientId,
    year,
    month,
  }: GetMonthlyApprovedSumInput): Promise<number> => {
    const now = new Date();
    const targetYear = year ?? now.getFullYear();
    const targetMonth = month ?? now.getMonth() + 1;
    const cacheKey = `branch_month_total:${clientId}:${branch}:${targetYear}-${targetMonth}`;

    try {
      if (redis.isReady) {
        const cached = await redis.get(cacheKey);
        if (cached !== null) {
          return parseFloat(cached);
        }
      }
    } catch (error) {
      logger.error(error, {
        service: 'limitService:getMonthlyApprovedSum:cacheGet',
        clientId,
        branch,
      });
    }

    const sum = await limitModel.getMonthlyApprovedSum({
      branch,
      clientId,
      year: targetYear,
      month: targetMonth,
    });

    try {
      if (redis.isReady) {
        await redis.set(cacheKey, sum.toString(), { EX: 300 });
      }
    } catch (error) {
      logger.error(error, {
        service: 'limitService:getMonthlyApprovedSum:cacheSet',
        clientId,
        branch,
      });
    }

    return sum;
  },

  invalidateBranchLimitCache: async ({
    branch,
    clientId,
  }: {
    branch: string;
    clientId: string;
  }): Promise<void> => {
    const cacheKey = `branch_limit:${clientId}:${branch}`;
    try {
      if (redis.isReady) {
        await redis.del(cacheKey);
      }
    } catch (error) {
      logger.error(error, {
        service: 'limitService:invalidateBranchLimitCache',
        clientId,
        branch,
      });
    }
  },

  invalidateMonthlyTotalCache: async ({
    branch,
    clientId,
  }: {
    branch: string;
    clientId: string;
  }): Promise<void> => {
    const now = new Date();
    const targetYear = now.getFullYear();
    const targetMonth = now.getMonth() + 1;
    const cacheKey = `branch_month_total:${clientId}:${branch}:${targetYear}-${targetMonth}`;

    try {
      if (redis.isReady) {
        await redis.del(cacheKey);
      }
    } catch (error) {
      logger.error(error, {
        service: 'limitService:invalidateMonthlyTotalCache',
        clientId,
        branch,
      });
    }
  },
};
