import { approval_status, lead_status, loan_type } from '@prisma/client';
import { parse } from 'date-fns';
import { v4 as uuid } from 'uuid';
import { prisma } from '../../prisma-client';

const DATE_FORMAT = 'dd-MM-yyyy';
// this is just created simply so that functional codes gets easy and simple to understand 
type Approve = {
  customerId: string;
  leadId: string;
  branch: string;
  approvalAmount: number;
  roi: number;
  monthlyIncome: number;
  salaryDate: string;
  repayDate: string;
  tenure: number;
  processingFeePercent: number;
  processingFee: number;
  gst: number;
  email: string;
  alternateNumber: string;
  cibilScore: number;
  status: approval_status;
  remark: string;
  loanPurpose: string;
  loanType: loan_type;
  approvalDate?: string;
  clientId: string;
}

//add approval for a lead
const addApproval = async ({
  customerId,
  leadId,
  branch,
  approvalAmount,
  roi,
  monthlyIncome,
  salaryDate,
  repayDate,
  tenure,
  processingFeePercent,
  processingFee,
  gst,
  email,
  alternateNumber,
  cibilScore,
  remark,
  status,
  loanPurpose,
  loanType,
  approvalDate,
  clientId,
}: Approve) => {
  const response = await prisma.approval.create({
    data: {
      approval_id: uuid(),
      customer_id: customerId,
      lead_id: leadId,
      branch,
      loan_amt_approved: approvalAmount,
      tenure: loanType === 'payday' ? 0 : tenure,
      roi,
      monthly_income: monthlyIncome,
      salary_date: salaryDate,
      repay_date: parse(repayDate, DATE_FORMAT, new Date()),
      processing_fee_percent: processingFeePercent,
      processing_fee: processingFee,
      gst,
      official_email: email,
      alternate_mobile: alternateNumber,
      cibil: cibilScore,
      final_remark: remark,
      status,
      loan_purpose: loanPurpose,
      loan_type: loanType,
      client_id: clientId,
      created_at: approvalDate
        ? parse(approvalDate, DATE_FORMAT, new Date())
        : new Date(),
    },
  });

  //keep the customer's contact details in sync with what credit verified
  await prisma.customers.update({
    where: {
      customer_id: customerId,
    },
    data: {
      alternate_mobile: alternateNumber,
      official_email: email,
      updated_at: new Date(),
    },
  });

  //loan number is derived from the autoincrement row_no, so it can only be
  //set after the row exists
  const approval = await prisma.approval.update({
    where: {
      approval_id: response.approval_id,
      client_id: clientId,
    },

    data: {
      loan_no: `LN${String(response.row_no).padStart(6, '0')}`,
    },
  });

  //*adding an approval moves the lead to the matching status
  await prisma.leads.update({
    where: {
      lead_id: leadId,
      client_id: clientId,
    },
    data: {
      status:
        status === 'Approved'
          ? lead_status.Approved
          : status === 'Pending'
            ? lead_status.Review_Approval
            : lead_status.Rejected,
      updated_at: new Date(),
    },
  });

  return approval;
};

//get the approval attached to a lead
const getApproval = async ({
  leadId,
  clientId,
}: {
  leadId: string;
  clientId: string;
}) => {
  const response = await prisma.approval.findFirst({
    where: {
      lead_id: leadId,
      client_id: clientId,
    },
    include: {
      leads: {
        include: {
          customers: true,
        },
      },
    },
  });

  return response;
};

//get every approval for a client
const getApprovals = async ({
  clientId,
  limit,
  offset,
  status,
}: {
  clientId: string;
  limit: number;
  offset: number;
  status?: approval_status;
}) => {
  const [approvals, count] = await Promise.all([
    prisma.approval.findMany({
      where: {
        client_id: clientId,
        ...(status ? { status } : {}),
      },
      include: {
        leads: {
          include: {
            customers: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
      take: limit,
      skip: offset,
    }),
    prisma.approval.count({
      where: {
        client_id: clientId,
        ...(status ? { status } : {}),
      },
    }),
  ]);

  return { approvals, count };
};

//edit an approval
const updateApproval = async ({
  approvalId,
  branch,
  approvalAmount,
  roi,
  monthlyIncome,
  salaryDate,
  repayDate,
  tenure,
  processingFeePercent,
  processingFee,
  gst,
  email,
  alternateNumber,
  cibilScore,
  loanPurpose,
  status,
  remark,
  clientId,
}: {
  approvalId: string;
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
  clientId: string;
}) => {
  //only the keys present in the payload are written, so a partial edit never
  //blanks out the untouched columns
  const response = await prisma.approval.update({
    where: {
      approval_id: approvalId,
      client_id: clientId,
    },
    data: {
      ...(branch !== undefined && { branch }),
      ...(approvalAmount !== undefined && {
        loan_amt_approved: approvalAmount,
      }),
      ...(roi !== undefined && { roi }),
      ...(monthlyIncome !== undefined && { monthly_income: monthlyIncome }),
      ...(salaryDate !== undefined && { salary_date: salaryDate }),
      ...(repayDate !== undefined && {
        repay_date: parse(repayDate, DATE_FORMAT, new Date()),
      }),
      ...(tenure !== undefined && { tenure }),
      ...(processingFeePercent !== undefined && {
        processing_fee_percent: processingFeePercent,
      }),
      ...(processingFee !== undefined && { processing_fee: processingFee }),
      ...(gst !== undefined && { gst }),
      ...(email !== undefined && { official_email: email }),
      ...(alternateNumber !== undefined && {
        alternate_mobile: alternateNumber,
      }),
      ...(cibilScore !== undefined && { cibil: cibilScore }),
      ...(loanPurpose !== undefined && { loan_purpose: loanPurpose }),
      ...(status !== undefined && { status }),
      ...(remark !== undefined && { final_remark: remark }),
      updated_at: new Date(),
    },
  });

  //*a status change on the approval has to be reflected on the lead
  if (status !== undefined) {
    await prisma.leads.update({
      where: {
        lead_id: response.lead_id,
        client_id: clientId,
      },
      data: {
        status:
          status === 'Approved'
            ? lead_status.Approved
            : status === 'Pending'
              ? lead_status.Review_Approval
              : lead_status.Rejected,
        updated_at: new Date(),
      },
    });
  }

  return response;
};

//delete an approval
const deleteApproval = async ({
  approvalId,
  clientId,
}: {
  approvalId: string;
  clientId: string;
}) => {
  const response = await prisma.approval.delete({
    where: {
      approval_id: approvalId,
      client_id: clientId,
    },
  });

  //*the lead goes back to pre-approval state once its approval is removed
  await prisma.leads.update({
    where: {
      lead_id: response.lead_id,
      client_id: clientId,
    },
    data: {
      status: lead_status.Documents_Received,
      updated_at: new Date(),
    },
  });

  return response;
};

const getApprovalById = async ({
  approvalId,
  clientId,
}: {
  approvalId: string;
  clientId: string;
}) => {
  const response = await prisma.approval.findFirst({
    where: {
      approval_id: approvalId,
      client_id: clientId,
    },
    include: {
      leads: {
        include: {
          customers: true,
        },
      },
    },
  });

  return response;
};

export const approvalModel = {
  addApproval,
  getApproval,
  getApprovalById,
  getApprovals,
  updateApproval,
  deleteApproval,
};
