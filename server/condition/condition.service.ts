import { Prisma, condition_operator } from '@prisma/client';
import { redis } from '../../redis-client';
import { logger } from '../../logger';
import { conditionModel } from './condition.model';
import {
  conditionTermsType,
  getConditionType,
  triggeredConditionType,
} from './condition-types';

const CACHE_TTL_SECONDS = 300;

const FIELD_VALUE: {
  [key: string]: (terms: conditionTermsType) => number;
} = {
  approvalAmount: terms => terms.approvalAmount,
  roi: terms => terms.roi,
  tenure: terms => terms.tenure,
  monthlyIncome: terms => terms.monthlyIncome,
  processingFee: terms => terms.processingFee,
  processingFeePercent: terms => terms.processingFeePercent,
  gst: terms => terms.gst,
  cibilScore: terms => terms.cibilScore,
};

const COMPARABLE_FIELDS = Object.keys(FIELD_VALUE);

const conditionCacheKey = ({ clientId }: { clientId: string }) =>
  `condition:${clientId}:active`;

const formatCondition = (
  condition: NonNullable<
    Prisma.PromiseReturnType<typeof conditionModel.getConditionById>
  >,
): getConditionType => ({
  id: condition.condition_id,
  field: condition.field,
  operator: condition.operator,
  value: condition.value,
  description: condition.description ?? '',
  isActive: condition.is_active,
  createdAt: condition.created_at,
  updatedAt: condition.updated_at,
});

const compare = ({
  operator,
  actual,
  value,
}: {
  operator: condition_operator;
  actual: number;
  value: number;
}): boolean => {
  switch (operator) {
    case condition_operator.gt:
      return actual > value;
    case condition_operator.gte:
      return actual >= value;
    case condition_operator.lt:
      return actual < value;
    case condition_operator.lte:
      return actual <= value;
    case condition_operator.eq:
      return actual === value;
    case condition_operator.neq:
      return actual !== value;
    default:
      return false;
  }
};

const getActiveConditions = async ({
  clientId,
}: {
  clientId: string;
}): Promise<getConditionType[]> => {
  const cacheKey = conditionCacheKey({ clientId });

  try {
    const cached = await redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached) as getConditionType[];
    }
  } catch (error) {
    logger.error(error, { source: 'condition:cache-read' });
  }

  const conditions = await conditionModel.getActiveConditions({ clientId });
  const conditionsData = conditions.map(formatCondition);

  try {
    await redis.set(cacheKey, JSON.stringify(conditionsData), {
      EX: CACHE_TTL_SECONDS,
    });
  } catch (error) {
    logger.error(error, { source: 'condition:cache-write' });
  }

  return conditionsData;
};

const getConditions = async ({
  clientId,
  activeOnly,
}: {
  clientId: string;
  activeOnly?: boolean;
}): Promise<getConditionType[]> => {
  const conditions = await conditionModel.getConditions({ clientId, activeOnly });

  return conditions.map(formatCondition);
};

const evaluateConditions = async ({
  terms,
  clientId,
}: {
  terms: conditionTermsType;
  clientId: string;
}): Promise<triggeredConditionType[]> => {
  const conditions = await getActiveConditions({ clientId });

  const triggered: triggeredConditionType[] = [];

  for (const condition of conditions) {
    const extractor = FIELD_VALUE[condition.field];

    if (!extractor) {
      continue;
    }

    const actual = extractor(terms);

    if (compare({ operator: condition.operator, actual, value: condition.value })) {
      triggered.push({
        id: condition.id,
        field: condition.field,
        operator: condition.operator,
        value: condition.value,
        actual,
        description: condition.description,
      });
    }
  }

  return triggered;
};

const invalidateConditionCache = async ({
  clientId,
}: {
  clientId: string;
}) => {
  try {
    await redis.del(conditionCacheKey({ clientId }));
  } catch (error) {
    logger.error(error, { source: 'condition:cache-invalidate' });
  }
};

export const conditionService = {
  COMPARABLE_FIELDS,
  formatCondition,
  getActiveConditions,
  getConditions,
  evaluateConditions,
  invalidateConditionCache,
};
