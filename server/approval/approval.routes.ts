import express, { Router } from 'express';
import { approval_status } from '@prisma/client';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { leadsModel } from '../leads/leads.model';
import { approvalModel } from './approval.model';
import { approvalService } from './approval.service';
import { conditionService } from '../condition/condition.service';
import { documentService } from '../document/document.service';
import { limitService } from '../limit/limit.service';
import {
  approvalDataType,
  getApprovalType,
  updateApprovalDataType,
} from './approval-types';

export const approvalRouter: Router = express.Router();

const DATE_REGEX = /^\d{2}-\d{2}-\d{4}$/;

//add approval for a lead
approvalRouter.post<
  { leadId: string },
  {
    message: string;
    hasTriggeredConditions?: boolean;
    triggeredConditions?: unknown;
    missingDocuments?: string[];
    isLimitExceeded?: boolean;
    branchLimit?: number | null;
    currentMonthTotal?: number;
  },
  approvalDataType
>(
  '/add/:leadId',
  fetchClient,
  async (req, res) => {
    try {
      const { leadId } = req.params;
      //@ts-ignore
      const clientId = req.clientId;

      const lead = await leadsModel.getLeadById({ leadId, clientId });

      if (lead === null) {
        return res.status(404).send({ message: 'Lead not found' });
      }

      const existingApproval = await approvalModel.getApproval({
        leadId,
        clientId,
      });

      if (existingApproval !== null) {
        return res
          .status(409)
          .send({ message: 'Approval for this lead already exists' });
      }

      const { repayDate, approvalAmount, roi, status } = req.body;

      if (!DATE_REGEX.test(repayDate ?? '')) {
        return res
          .status(400)
          .send({ message: 'repayDate is required in dd-MM-yyyy format' });
      }

      if (typeof approvalAmount !== 'number' || approvalAmount <= 0) {
        return res
          .status(400)
          .send({ message: 'approvalAmount must be a positive number' });
      }

      if (typeof roi !== 'number' || roi < 0) {
        return res
          .status(400)
          .send({ message: 'roi must be a non-negative number' });
      }

      if (!Object.values(approval_status).includes(status)) {
        return res.status(400).send({
          message: `status must be one of ${Object.values(
            approval_status,
          ).join(', ')}`,
        });
      }

      // Check required documents for loan type (Task 2 Hard Block)
      const targetLoanType = req.body.loanType || 'payday';
      const requiredDocs = await documentService.getRequiredDocuments({
        loanType: targetLoanType,
        clientId,
      });
      const submittedDocs = await documentService.getSubmittedDocuments({
        leadId,
        clientId,
      });
      const missingDocs = documentService.checkMissingDocuments({
        requiredDocuments: requiredDocs,
        submittedDocuments: submittedDocs,
      });

      if (missingDocs.length > 0) {
        return res.status(422).send({
          message: `Approval blocked: missing required documents for loan type '${targetLoanType}'`,
          missingDocuments: missingDocs,
        });
      }

      // Check active condition rules (Task 1 Soft Rule)
      const activeConditions = await conditionService.getActiveConditions({
        clientId,
      });
      const triggeredConditions = conditionService.evaluateConditions({
        approvalInput: req.body as unknown as Record<string, unknown>,
        activeConditions,
      });

      let finalStatus: approval_status = status;
      if (triggeredConditions.length > 0 && status === approval_status.Approved) {
        finalStatus = approval_status.Pending;
      }

      // Check Branch Monthly Approval Limit (Task 3 Soft Rule)
      const targetBranch = lead.branch || req.body.branch;
      const branchLimitRecord = await limitService.getBranchLimit({
        branch: targetBranch,
        clientId,
      });

      let isLimitExceeded = false;
      let branchLimit: number | null = null;
      let currentMonthTotal = 0;

      if (branchLimitRecord !== null) {
        branchLimit = branchLimitRecord.monthlyLimit;
        const existingApprovedSum = await limitService.getMonthlyApprovedSum({
          branch: targetBranch,
          clientId,
        });

        currentMonthTotal = existingApprovedSum + (status === approval_status.Approved ? approvalAmount : 0);

        if (currentMonthTotal > branchLimit && status === approval_status.Approved) {
          isLimitExceeded = true;
          finalStatus = approval_status.Pending;
        }
      }

      await approvalModel.addApproval({
        customerId: lead.customer_id,
        leadId,
        ...req.body,
        status: finalStatus,
        tenure: req.body.tenure || 0,
        loanType: req.body.loanType || 'payday',
        clientId,
      });

      await approvalService.invalidateApprovalCache({ leadId, clientId });
      if (finalStatus === approval_status.Approved) {
        await limitService.invalidateMonthlyTotalCache({
          branch: targetBranch,
          clientId,
        });
      }

      res.status(200).send({
        message: isLimitExceeded
          ? 'Approval added (Branch monthly limit exceeded: manual review required)'
          : triggeredConditions.length > 0
          ? 'Approval added (Condition triggered: manual review required)'
          : 'Approval added',
        hasTriggeredConditions: triggeredConditions.length > 0,
        triggeredConditions,
        isLimitExceeded,
        branchLimit,
        currentMonthTotal: branchLimitRecord !== null ? currentMonthTotal : undefined,
      });
    } catch (error) {
      logger.error(error, {
        route: req.route.path,
        //@ts-ignore
        clientId: req.clientId,
      });
      res.status(500).send({ message: 'Some error occured!' });
    }
  },
);



//get the approval of a lead
approvalRouter.get<
  { leadId: string },
  { approvalData: getApprovalType } | { message: string }
>('/get/:leadId', fetchClient, async (req, res) => {
  try {
    const { leadId } = req.params;
    //@ts-ignore
    const clientId = req.clientId;

    const approvalData = await approvalService.getApproval({
      leadId,
      clientId,
    });

    if (approvalData === null) {
      return res.status(404).send({ message: 'Approval not found' });
    }

    res.status(200).send({ approvalData });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

//list approvals of a client
approvalRouter.get<
  Record<never, never>,
  | { approvalsData: getApprovalType[]; approvalsCount: number }
  | { message: string }
>('/get-all', fetchClient, async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 10;
    const offset = Number(req.query.offset) || 0;
    const status = req.query.status as approval_status | undefined;

    //@ts-ignore
    const clientId = req.clientId;

    if (status !== undefined && !Object.values(approval_status).includes(status)) {
      return res.status(400).send({
        message: `status must be one of ${Object.values(approval_status).join(
          ', ',
        )}`,
      });
    }

    const approvals = await approvalService.getApprovals({
      clientId,
      limit,
      offset,
      status,
    });

    res.status(200).send(approvals);
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

//edit an approval
approvalRouter.put<
  { approvalId: string },
  { message: string },
  updateApprovalDataType
>('/update/:approvalId', fetchClient, async (req, res) => {
  try {
    const { approvalId } = req.params;
    //@ts-ignore
    const clientId = req.clientId;

    const approval = await approvalModel.getApprovalById({
      approvalId,
      clientId,
    });

    if (approval === null) {
      return res.status(404).send({ message: 'Approval not found' });
    }

    const { repayDate, approvalAmount, status } = req.body;

    if (repayDate !== undefined && !DATE_REGEX.test(repayDate)) {
      return res
        .status(400)
        .send({ message: 'repayDate must be in dd-MM-yyyy format' });
    }

    if (
      approvalAmount !== undefined &&
      (typeof approvalAmount !== 'number' || approvalAmount <= 0)
    ) {
      return res
        .status(400)
        .send({ message: 'approvalAmount must be a positive number' });
    }

    if (
      status !== undefined &&
      !Object.values(approval_status).includes(status)
    ) {
      return res.status(400).send({
        message: `status must be one of ${Object.values(approval_status).join(
          ', ',
        )}`,
      });
    }

    await approvalModel.updateApproval({
      approvalId,
      ...req.body,
      clientId,
    });

    await approvalService.invalidateApprovalCache({
      leadId: approval.lead_id,
      clientId,
    });

    res.status(200).send({ message: 'Approval updated' });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

//delete an approval
approvalRouter.delete<{ approvalId: string }, { message: string }>(
  '/delete/:approvalId',
  fetchClient,
  async (req, res) => {
    try {
      const { approvalId } = req.params;
      //@ts-ignore
      const clientId = req.clientId;

      const approval = await approvalModel.getApprovalById({
        approvalId,
        clientId,
      });

      if (approval === null) {
        return res.status(404).send({ message: 'Approval not found' });
      }

      await approvalModel.deleteApproval({ approvalId, clientId });

      await approvalService.invalidateApprovalCache({
        leadId: approval.lead_id,
        clientId,
      });

      await limitService.invalidateMonthlyTotalCache({
        branch: approval.branch,
        clientId,
      });

      res.status(200).send({ message: 'Approval deleted' });
    } catch (error) {
      logger.error(error, {
        route: req.route.path,
        //@ts-ignore
        clientId: req.clientId,
      });
      res.status(500).send({ message: 'Some error occured!' });
    }
  },
);
