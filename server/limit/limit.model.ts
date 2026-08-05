import { PrismaClient } from '@prisma/client';
import {
  SetBranchLimitInput,
  RemoveBranchLimitInput,
  GetBranchLimitInput,
  ListBranchLimitsInput,
  GetMonthlyApprovedSumInput,
  BranchLimitRecord,
} from './limit-types';

const prisma = new PrismaClient();

export const limitModel = {
  async setBranchLimit({
    branch,
    monthlyLimit,
    clientId,
  }: SetBranchLimitInput): Promise<BranchLimitRecord> {
    const record = await prisma.branch_monthly_limits.upsert({
      where: {
        client_id_branch: {
          client_id: clientId,
          branch,
        },
      },
      update: {
        monthly_limit: monthlyLimit,
        updated_at: new Date(),
      },
      create: {
        branch,
        monthly_limit: monthlyLimit,
        client_id: clientId,
      },
    });

    return {
      id: record.id,
      branch: record.branch,
      monthlyLimit: record.monthly_limit,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
      clientId: record.client_id,
    };
  },

  async removeBranchLimit({
    branch,
    clientId,
  }: RemoveBranchLimitInput): Promise<boolean> {
    const existing = await prisma.branch_monthly_limits.findUnique({
      where: {
        client_id_branch: {
          client_id: clientId,
          branch,
        },
      },
    });

    if (!existing) {
      return false;
    }

    await prisma.branch_monthly_limits.delete({
      where: {
        client_id_branch: {
          client_id: clientId,
          branch,
        },
      },
    });

    return true;
  },

  async getBranchLimit({
    branch,
    clientId,
  }: GetBranchLimitInput): Promise<BranchLimitRecord | null> {
    const record = await prisma.branch_monthly_limits.findUnique({
      where: {
        client_id_branch: {
          client_id: clientId,
          branch,
        },
      },
    });

    if (!record) {
      return null;
    }

    return {
      id: record.id,
      branch: record.branch,
      monthlyLimit: record.monthly_limit,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
      clientId: record.client_id,
    };
  },

  async listBranchLimits({
    clientId,
  }: ListBranchLimitsInput): Promise<BranchLimitRecord[]> {
    const records = await prisma.branch_monthly_limits.findMany({
      where: {
        client_id: clientId,
      },
      orderBy: {
        branch: 'asc',
      },
    });

    return records.map((record) => ({
      id: record.id,
      branch: record.branch,
      monthlyLimit: record.monthly_limit,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
      clientId: record.client_id,
    }));
  },

  async getMonthlyApprovedSum({
    branch,
    clientId,
    year,
    month,
  }: GetMonthlyApprovedSumInput): Promise<number> {
    const now = new Date();
    const targetYear = year ?? now.getFullYear();
    const targetMonth = month ?? now.getMonth() + 1; // 1-indexed (1 to 12)

    const startDate = new Date(targetYear, targetMonth - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59, 999);

    const aggregateResult = await prisma.approval.aggregate({
      where: {
        client_id: clientId,
        branch,
        status: 'Approved',
        created_at: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        loan_amt_approved: true,
      },
    });

    return aggregateResult._sum.loan_amt_approved ?? 0;
  },
};
