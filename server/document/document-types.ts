import { loan_type } from '@prisma/client';

export interface AddRequiredDocInput {
  loanType: loan_type;
  documentName: string;
}

export interface RemoveRequiredDocInput {
  loanType: loan_type;
  documentName: string;
}

export interface SubmitLeadDocInput {
  leadId: string;
  documentName: string;
}

export interface RequiredDocResponse {
  id: string;
  loanType: loan_type;
  documentName: string;
  createdAt: Date;
}

export interface SubmittedDocResponse {
  id: string;
  leadId: string;
  documentName: string;
  createdAt: Date;
}
