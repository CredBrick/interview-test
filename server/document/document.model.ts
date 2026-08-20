import { loan_type } from '@prisma/client';
import { v4 as uuid } from 'uuid';
import { prisma } from '../../prisma-client';

const addRequirement = async ({
  clientId,
  loanType,
  documentName,
}: {
  clientId: string;
  loanType: loan_type;
  documentName: string;
}) =>
  prisma.document_requirement.create({
    data: {
      requirement_id: uuid(),
      client_id: clientId,
      loan_type: loanType,
      document_name: documentName,
    },
  });

const getRequirementById = async ({
  clientId,
  requirementId,
}: {
  clientId: string;
  requirementId: string;
}) =>
  prisma.document_requirement.findFirst({
    where: { client_id: clientId, requirement_id: requirementId },
  });

const getRequirements = async ({
  clientId,
  loanType,
}: {
  clientId: string;
  loanType: loan_type;
}) =>
  prisma.document_requirement.findMany({
    where: { client_id: clientId, loan_type: loanType },
    orderBy: { document_name: 'asc' },
  });

const removeRequirement = async ({
  clientId,
  requirementId,
}: {
  clientId: string;
  requirementId: string;
}) =>
  prisma.document_requirement.delete({
    where: { requirement_id: requirementId, client_id: clientId },
  });

const addSubmission = async ({
  clientId,
  leadId,
  documentName,
}: {
  clientId: string;
  leadId: string;
  documentName: string;
}) =>
  prisma.document_submission.upsert({
    where: {
      client_id_lead_id_document_name: {
        client_id: clientId,
        lead_id: leadId,
        document_name: documentName,
      },
    },
    create: {
      submission_id: uuid(),
      client_id: clientId,
      lead_id: leadId,
      document_name: documentName,
    },
    update: { submitted_at: new Date() },
  });

const getSubmissions = async ({
  clientId,
  leadId,
}: {
  clientId: string;
  leadId: string;
}) =>
  prisma.document_submission.findMany({
    where: { client_id: clientId, lead_id: leadId },
    orderBy: { submitted_at: 'desc' },
  });

export const documentModel = {
  addRequirement,
  getRequirementById,
  getRequirements,
  removeRequirement,
  addSubmission,
  getSubmissions,
};
