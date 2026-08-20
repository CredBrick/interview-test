import { approval_status, loan_type } from '@prisma/client';
import { triggeredConditionType } from '../condition/condition-types';

export type approvalDataType = {
  branch: string;
  approvalAmount: number;
  roi: number;
  monthlyIncome: number;
  salaryDate: string;
  repayDate: string;
  tenure?: number;
  processingFeePercent: number;
  processingFee: number;
  gst: number;
  email: string;
  alternateNumber: string;
  cibilScore: number;
  loanPurpose: string;
  loanType?: loan_type;
  status: approval_status;
  approvalDate?: string;
  remark: string;
};

export type updateApprovalDataType = {
  branch?: string;
  approvalAmount?: number;
  roi?: number;
  monthlyIncome?: number;
  salaryDate?: string;
  repayDate?: string;
  tenure?: number;
  processingFeePercent?: number;
  processingFee?: number;
  gst?: number;
  email?: string;
  alternateNumber?: string;
  cibilScore?: number;
  loanPurpose?: string;
  status?: approval_status;
  remark?: string;
};

export type getApprovalType = {
  id: string;
  leadId: string;
  customerId: string;
  loanNo: string;
  loanType: loan_type;
  branch: string;
  approvalAmount: number;
  tenure: number;
  roi: number;
  salaryDate: string;
  repayDate: Date;
  processingFeePercent: number;
  processingFee: number;
  gst: number;
  disbursalAmount: number;
  alternateNumber: string;
  email: string;
  cibilScore: number;
  monthlyIncome: number;
  status: approval_status;
  loanPurpose: string;
  remark: string;
  customerName: string;
  approvalDate: Date;
  updatedAt: Date;
};

export type addApprovalResponse =
  | {
      message: string;
      status: approval_status;
      triggeredConditions: triggeredConditionType[];
      branchLimit?: number;
      branchTotal?: number;
    }
  | { message: string; missingDocuments: string[] }
  | { message: string };
