export type ConditionOperator = 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq';

export interface addConditionDataType {
  fieldName: string;
  operator: ConditionOperator;
  value: string;
  description?: string;
}

export interface conditionResponseType {
  id: string;
  fieldName: string;
  operator: ConditionOperator;
  value: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface triggeredConditionType {
  conditionId: string;
  fieldName: string;
  operator: string;
  expectedValue: string;
  actualValue: unknown;
  description?: string;
}
