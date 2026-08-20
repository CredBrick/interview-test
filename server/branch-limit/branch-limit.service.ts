import { addMonths, startOfMonth } from 'date-fns';
import { branchLimitModel } from './branch-limit.model';
import { branchLimitResponse } from './branch-limit-types';

const monthBounds = () => {
  const start = startOfMonth(new Date());
  return { start, end: addMonths(start, 1) };
};

const getLimitWithTotal = async ({
  clientId,
  branch,
}: {
  clientId: string;
  branch: string;
}): Promise<branchLimitResponse | null> => {
  const limit = await branchLimitModel.getLimit({ clientId, branch });
  if (limit === null) return null;
  const { start, end } = monthBounds();
  const monthTotal = await branchLimitModel.getMonthTotal({
    clientId,
    branch,
    start,
    end,
  });
  return { branch, limit: limit.limit_amount, monthTotal };
};

export const branchLimitService = { monthBounds, getLimitWithTotal };
