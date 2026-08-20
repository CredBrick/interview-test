import { Prisma, loan_type } from '@prisma/client';
import { logger } from '../../logger';
import { redis } from '../../redis-client';
import { documentModel } from './document.model';
import {
  documentRequirementType,
  documentSubmissionType,
} from './document-types';

const CACHE_TTL_SECONDS = 300;

const requirementCacheKey = ({
  clientId,
  loanType,
}: {
  clientId: string;
  loanType: loan_type;
}) => `document:req:${clientId}:${loanType}`;

const formatRequirement = (
  requirement: NonNullable<
    Prisma.PromiseReturnType<typeof documentModel.getRequirementById>
  >,
): documentRequirementType => ({
  id: requirement.requirement_id,
  loanType: requirement.loan_type,
  documentName: requirement.document_name,
});

const formatSubmission = (
  submission: Prisma.PromiseReturnType<
    typeof documentModel.getSubmissions
  >[number],
): documentSubmissionType => ({
  id: submission.submission_id,
  leadId: submission.lead_id,
  documentName: submission.document_name,
  submittedAt: submission.submitted_at,
});

const getRequirements = async ({
  clientId,
  loanType,
}: {
  clientId: string;
  loanType: loan_type;
}): Promise<documentRequirementType[]> => {
  const cacheKey = requirementCacheKey({ clientId, loanType });
  try {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached) as documentRequirementType[];
  } catch (error) {
    logger.error(error, { source: 'document:cache-read' });
  }
  const requirements = await documentModel.getRequirements({
    clientId,
    loanType,
  });
  const response = requirements.map(formatRequirement);
  try {
    await redis.set(cacheKey, JSON.stringify(response), {
      EX: CACHE_TTL_SECONDS,
    });
  } catch (error) {
    logger.error(error, { source: 'document:cache-write' });
  }
  return response;
};

const getSubmissions = async ({
  clientId,
  leadId,
}: {
  clientId: string;
  leadId: string;
}): Promise<documentSubmissionType[]> => {
  const submissions = await documentModel.getSubmissions({ clientId, leadId });
  return submissions.map(formatSubmission);
};

const getMissingDocuments = async ({
  clientId,
  leadId,
  loanType,
}: {
  clientId: string;
  leadId: string;
  loanType: loan_type;
}): Promise<string[]> => {
  const [requirements, submissions] = await Promise.all([
    getRequirements({ clientId, loanType }),
    getSubmissions({ clientId, leadId }),
  ]);
  const submitted = new Set(submissions.map(item => item.documentName));
  return requirements
    .map(item => item.documentName)
    .filter(documentName => !submitted.has(documentName));
};

const invalidateRequirementCache = async ({
  clientId,
  loanType,
}: {
  clientId: string;
  loanType: loan_type;
}) => {
  try {
    await redis.del(requirementCacheKey({ clientId, loanType }));
  } catch (error) {
    logger.error(error, { source: 'document:cache-invalidate' });
  }
};

export const documentService = {
  getRequirements,
  getSubmissions,
  getMissingDocuments,
  invalidateRequirementCache,
};
