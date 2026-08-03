import { Prisma } from '@prisma/client';
import { redis } from '../../redis-client';
import { logger } from '../../logger';
import { approvalModel } from './approval.model';
import { getApprovalType } from './approval-types';

const CACHE_TTL_SECONDS = 300;

const approvalCacheKey = ({
  leadId,
  clientId,
}: {
  leadId: string;
  clientId: string;
}) => `approval:${clientId}:${leadId}`;

//db row -> api response shape
const formatApproval = (
  approval: Prisma.PromiseReturnType<typeof approvalModel.getApproval>,
): getApprovalType => {
  const gstAmount = approval.processing_fee * approval.gst * 0.01;
  const disbursalAmount =
    approval.loan_amt_approved - approval.processing_fee - gstAmount;

  return {
    id: approval.approval_id,
    leadId: approval.lead_id,
    customerId: approval.customer_id,
    loanNo: approval.loan_no ?? '',
    loanType: approval.loan_type,
    branch: approval.branch,
    approvalAmount: approval.loan_amt_approved,
    tenure: approval.tenure,
    roi: approval.roi,
    salaryDate: approval.salary_date ?? '',
    repayDate: approval.repay_date,
    processingFeePercent: approval.processing_fee_percent,
    processingFee: approval.processing_fee,
    gst: approval.gst,
    disbursalAmount,
    alternateNumber: approval.alternate_mobile,
    email: approval.official_email,
    cibilScore: approval.cibil,
    monthlyIncome: approval.monthly_income,
    status: approval.status,
    loanPurpose: approval.loan_purpose ?? '',
    remark: approval.final_remark ?? '',
    customerName: approval.leads?.customers?.name ?? 'N/A',
    approvalDate: approval.created_at,
    updatedAt: approval.updated_at,
  };
};

//read-through cache: an approval is read far more often than it is written
const getApproval = async ({
  leadId,
  clientId,
}: {
  leadId: string;
  clientId: string;
}): Promise<getApprovalType | null> => {
  const cacheKey = approvalCacheKey({ leadId, clientId });

  try {
    const cached = await redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached) as getApprovalType;
    }
  } catch (error) {
    //a cache miss must never fail the request — fall through to the db
    logger.error(error, { source: 'approval:cache-read' });
  }

  const approval = await approvalModel.getApproval({ leadId, clientId });

  if (approval === null) {
    return null;
  }

  const approvalData = formatApproval(approval);

  try {
    await redis.set(cacheKey, JSON.stringify(approvalData), {
      EX: CACHE_TTL_SECONDS,
    });
  } catch (error) {
    logger.error(error, { source: 'approval:cache-write' });
  }

  return approvalData;
};

const getApprovals = async ({
  clientId,
  limit,
  offset,
  status,
}: {
  clientId: string;
  limit: number;
  offset: number;
  status?: getApprovalType['status'];
}) => {
  const { approvals, count } = await approvalModel.getApprovals({
    clientId,
    limit,
    offset,
    status,
  });

  return {
    approvalsData: approvals.map(formatApproval),
    approvalsCount: count,
  };
};

//call after every write so the next read does not serve a stale row
const invalidateApprovalCache = async ({
  leadId,
  clientId,
}: {
  leadId: string;
  clientId: string;
}) => {
  try {
    await redis.del(approvalCacheKey({ leadId, clientId }));
  } catch (error) {
    logger.error(error, { source: 'approval:cache-invalidate' });
  }
};

export const approvalService = {
  formatApproval,
  getApproval,
  getApprovals,
  invalidateApprovalCache,
};
