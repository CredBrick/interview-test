import { redis } from '../../redis-client';
import { logger } from '../../logger';
import { conditionModel } from './condition.model';
import {
  conditionResponseType,
  triggeredConditionType,
} from './condition-types';

export const conditionService = {
  getActiveConditions: async ({
    clientId,
  }: {
    clientId: string;
  }): Promise<conditionResponseType[]> => {
    const cacheKey = `conditions:${clientId}`;

    try {
      if (redis.isReady) {
        const cachedData = await redis.get(cacheKey);
        if (cachedData) {
          return JSON.parse(cachedData);
        }
      }
    } catch (error) {
      logger.error(error, {
        service: 'conditionService:getActiveConditions:cacheGet',
        clientId,
      });
    }

    const rawConditions = await conditionModel.getActiveConditions({ clientId });

    const formattedConditions: conditionResponseType[] = rawConditions.map(
      (c) => ({
        id: c.condition_id,
        fieldName: c.field_name,
        operator: c.operator as conditionResponseType['operator'],
        value: c.value,
        description: c.description || undefined,
        isActive: c.is_active,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      }),
    );

    try {
      if (redis.isReady) {
        await redis.set(cacheKey, JSON.stringify(formattedConditions), {
          EX: 3600,
        });
      }
    } catch (error) {
      logger.error(error, {
        service: 'conditionService:getActiveConditions:cacheSet',
        clientId,
      });
    }

    return formattedConditions;
  },

  invalidateConditionCache: async ({
    clientId,
  }: {
    clientId: string;
  }): Promise<void> => {
    const cacheKey = `conditions:${clientId}`;
    try {
      if (redis.isReady) {
        await redis.del(cacheKey);
      }
    } catch (error) {
      logger.error(error, {
        service: 'conditionService:invalidateConditionCache',
        clientId,
      });
    }
  },


  /**
   * Generic, zero-hardcoding evaluation engine.
   * Compares input object properties against client-configured dynamic rules.
   */
  evaluateConditions: ({
    approvalInput,
    activeConditions,
  }: {
    approvalInput: Record<string, unknown>;
    activeConditions: conditionResponseType[];
  }): triggeredConditionType[] => {
    const triggered: triggeredConditionType[] = [];

    for (const cond of activeConditions) {
      const fieldVal = approvalInput[cond.fieldName];
      if (fieldVal === undefined || fieldVal === null) {
        continue;
      }

      const isTriggered = compareValues({
        actual: fieldVal,
        operator: cond.operator,
        expected: cond.value,
      });

      if (isTriggered) {
        triggered.push({
          conditionId: cond.id,
          fieldName: cond.fieldName,
          operator: cond.operator,
          expectedValue: cond.value,
          actualValue: fieldVal,
          description: cond.description,
        });
      }
    }

    return triggered;
  },
};

function compareValues({
  actual,
  operator,
  expected,
}: {
  actual: unknown;
  operator: string;
  expected: string;
}): boolean {
  const numericActual = Number(actual);
  const numericExpected = Number(expected);

  const isNumeric = !isNaN(numericActual) && !isNaN(numericExpected);

  if (isNumeric) {
    switch (operator) {
      case 'gt':
        return numericActual > numericExpected;
      case 'gte':
        return numericActual >= numericExpected;
      case 'lt':
        return numericActual < numericExpected;
      case 'lte':
        return numericActual <= numericExpected;
      case 'eq':
        return numericActual === numericExpected;
      case 'neq':
        return numericActual !== numericExpected;
      default:
        return false;
    }
  }

  const strActual = String(actual).toLowerCase();
  const strExpected = expected.toLowerCase();

  switch (operator) {
    case 'eq':
      return strActual === strExpected;
    case 'neq':
      return strActual !== strExpected;
    case 'gt':
      return strActual > strExpected;
    case 'gte':
      return strActual >= strExpected;
    case 'lt':
      return strActual < strExpected;
    case 'lte':
      return strActual <= strExpected;
    default:
      return false;
  }
}
