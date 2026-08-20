import { condition_operator } from '@prisma/client';

export type conditionFieldType =
  | 'approvalAmount'
  | 'roi'
  | 'tenure'
  | 'monthlyIncome'
  | 'processingFee'
  | 'processingFeePercent'
  | 'gst'
  | 'cibilScore';

export type conditionTermsType = {
  approvalAmount: number;
  roi: number;
  tenure: number;
  monthlyIncome: number;
  processingFee: number;
  processingFeePercent: number;
  gst: number;
  cibilScore: number;
};

export type addConditionDataType = {
  field: conditionFieldType;
  operator: condition_operator;
  value: number;
  description?: string;
  isActive?: boolean;
};

export type getConditionType = {
  id: string;
  field: string;
  operator: condition_operator;
  value: number;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type triggeredConditionType = {
  id: string;
  field: string;
  operator: condition_operator;
  value: number;
  actual: number;
  description: string;
};
