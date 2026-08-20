import { approval_status } from '@prisma/client';
import { prisma } from '../../prisma-client';

const setLimit = async ({
  clientId,
  branch,
  limit,
}: {
  clientId: string;
  branch: string;
  limit: number;
}) =>
  prisma.branch_limit.upsert({
    where: { client_id_branch: { client_id: clientId, branch } },
    create: { client_id: clientId, branch, limit_amount: limit },
    update: { limit_amount: limit, updated_at: new Date() },
  });

const getLimit = async ({
  clientId,
  branch,
}: {
  clientId: string;
  branch: string;
}) =>
  prisma.branch_limit.findFirst({
    where: { client_id: clientId, branch },
  });

const listLimits = async ({ clientId }: { clientId: string }) =>
  prisma.branch_limit.findMany({
    where: { client_id: clientId },
    orderBy: { branch: 'asc' },
  });

const removeLimit = async ({
  clientId,
  branch,
}: {
  clientId: string;
  branch: string;
}) =>
  prisma.branch_limit.delete({
    where: { client_id_branch: { client_id: clientId, branch } },
  });

const getMonthTotal = async ({
  clientId,
  branch,
  start,
  end,
}: {
  clientId: string;
  branch: string;
  start: Date;
  end: Date;
}) => {
  const result = await prisma.approval.aggregate({
    where: {
      client_id: clientId,
      branch,
      status: approval_status.Approved,
      created_at: { gte: start, lt: end },
    },
    _sum: { loan_amt_approved: true },
  });
  return result._sum.loan_amt_approved ?? 0;
};

export const branchLimitModel = {
  setLimit,
  getLimit,
  listLimits,
  removeLimit,
  getMonthTotal,
};
