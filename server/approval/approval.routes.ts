import express, { Router } from 'express';
import { approval_status } from '@prisma/client';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { leadsModel } from '../leads/leads.model';
import { approvalModel } from './approval.model';
import { approvalService } from './approval.service';
import {
  approvalDataType,
  getApprovalType,
  updateApprovalDataType,
} from './approval-types';

export const approvalRouter: Router = express.Router();

const DATE_REGEX = /^\d{2}-\d{2}-\d{4}$/;

//add approval for a lead
approvalRouter.post<{ leadId: string }, { message: string }, approvalDataType>(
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

      await approvalModel.addApproval({
        customerId: lead.customer_id,
        leadId,
        ...req.body,
        tenure: req.body.tenure || 0,
        loanType: req.body.loanType || 'payday',
        clientId,
      });

      await approvalService.invalidateApprovalCache({ leadId, clientId });

      res.status(200).send({ message: 'Approval added' });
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
