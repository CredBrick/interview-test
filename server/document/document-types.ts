import { loan_type } from '@prisma/client';

export type addRequirementDataType = {
  loanType: loan_type;
  documentName: string;
};

export type addSubmissionDataType = {
  documentName: string;
};

export type documentRequirementType = {
  id: string;
  loanType: loan_type;
  documentName: string;
};

export type documentSubmissionType = {
  id: string;
  leadId: string;
  documentName: string;
  submittedAt: Date;
};
