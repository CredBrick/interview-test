import { loan_type } from '@prisma/client';
import { prisma } from '../../prisma-client';

export const documentModel = {
  addRequiredDocument: async ({
    loanType,
    documentName,
    clientId,
  }: {
    loanType: loan_type;
    documentName: string;
    clientId: string;
  }) => {
    return await prisma.loan_required_documents.upsert({
      where: {
        client_id_loan_type_document_name: {
          client_id: clientId,
          loan_type: loanType,
          document_name: documentName,
        },
      },
      update: {},
      create: {
        loan_type: loanType,
        document_name: documentName,
        client_id: clientId,
      },
    });
  },

  removeRequiredDocument: async ({
    loanType,
    documentName,
    clientId,
  }: {
    loanType: loan_type;
    documentName: string;
    clientId: string;
  }) => {
    return await prisma.loan_required_documents.deleteMany({
      where: {
        client_id: clientId,
        loan_type: loanType,
        document_name: documentName,
      },
    });
  },

  getRequiredDocuments: async ({
    loanType,
    clientId,
  }: {
    loanType: loan_type;
    clientId: string;
  }) => {
    return await prisma.loan_required_documents.findMany({
      where: {
        client_id: clientId,
        loan_type: loanType,
      },
      orderBy: {
        created_at: 'asc',
      },
    });
  },

  submitLeadDocument: async ({
    leadId,
    documentName,
    clientId,
  }: {
    leadId: string;
    documentName: string;
    clientId: string;
  }) => {
    return await prisma.lead_submitted_documents.upsert({
      where: {
        client_id_lead_id_document_name: {
          client_id: clientId,
          lead_id: leadId,
          document_name: documentName,
        },
      },
      update: {},
      create: {
        lead_id: leadId,
        document_name: documentName,
        client_id: clientId,
      },
    });
  },

  getSubmittedDocuments: async ({
    leadId,
    clientId,
  }: {
    leadId: string;
    clientId: string;
  }) => {
    return await prisma.lead_submitted_documents.findMany({
      where: {
        client_id: clientId,
        lead_id: leadId,
      },
      orderBy: {
        created_at: 'asc',
      },
    });
  },
};
