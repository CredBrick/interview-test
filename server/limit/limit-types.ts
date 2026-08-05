export interface SetBranchLimitInput {
  branch: string;
  monthlyLimit: number;
  clientId: string;
}

export interface RemoveBranchLimitInput {
  branch: string;
  clientId: string;
}

export interface GetBranchLimitInput {
  branch: string;
  clientId: string;
}

export interface ListBranchLimitsInput {
  clientId: string;
}

export interface GetMonthlyApprovedSumInput {
  branch: string;
  clientId: string;
  year?: number;
  month?: number;
}

export interface BranchLimitRecord {
  id: string;
  branch: string;
  monthlyLimit: number;
  createdAt: Date;
  updatedAt: Date;
  clientId: string;
}

export interface BranchLimitAndTotalResult {
  branch: string;
  monthlyLimit: number | null;
  currentMonthTotal: number;
}
