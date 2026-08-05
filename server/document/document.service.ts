import { loan_type } from '@prisma/client';
import { redis } from '../../redis-client';
import { logger } from '../../logger';
import { documentModel } from './document.model';

export const documentService = {
  getRequiredDocuments: async ({
    loanType,
    clientId,
  }: {
    loanType: loan_type;
    clientId: string;
  }): Promise<string[]> => {
    const cacheKey = `req_docs:${clientId}:${loanType}`;

    try {
      if (redis.isReady) {
        const cached = await redis.get(cacheKey);
        if (cached) {
          return JSON.parse(cached);
        }
      }
    } catch (error) {
      logger.error(error, {
        source: 'documentService:getRequiredDocuments:cacheGet',
        clientId,
        loanType,
      });
    }

    const records = await documentModel.getRequiredDocuments({
      loanType,
      clientId,
    });

    const documentNames = records.map((r) => r.document_name);

    try {
      if (redis.isReady) {
        await redis.set(cacheKey, JSON.stringify(documentNames), {
          EX: 3600,
        });
      }
    } catch (error) {
      logger.error(error, {
        source: 'documentService:getRequiredDocuments:cacheSet',
        clientId,
        loanType,
      });
    }

    return documentNames;
  },

  invalidateRequiredDocCache: async ({
    loanType,
    clientId,
  }: {
    loanType: loan_type;
    clientId: string;
  }): Promise<void> => {
    const cacheKey = `req_docs:${clientId}:${loanType}`;
    try {
      if (redis.isReady) {
        await redis.del(cacheKey);
      }
    } catch (error) {
      logger.error(error, {
        source: 'documentService:invalidateRequiredDocCache',
        clientId,
        loanType,
      });
    }
  },

  getSubmittedDocuments: async ({
    leadId,
    clientId,
  }: {
    leadId: string;
    clientId: string;
  }): Promise<string[]> => {
    const records = await documentModel.getSubmittedDocuments({
      leadId,
      clientId,
    });

    return records.map((r) => r.document_name);
  },

  checkMissingDocuments: ({
    requiredDocuments,
    submittedDocuments,
  }: {
    requiredDocuments: string[];
    submittedDocuments: string[];
  }): string[] => {
    const submittedSet = new Set(
      submittedDocuments.map((d) => d.trim().toLowerCase()),
    );

    return requiredDocuments.filter(
      (reqDoc) => !submittedSet.has(reqDoc.trim().toLowerCase()),
    );
  },
};
