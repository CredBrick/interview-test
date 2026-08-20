import express, { Router } from 'express';
import { Prisma, loan_type } from '@prisma/client';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { leadsModel } from '../leads/leads.model';
import { documentModel } from './document.model';
import { documentService } from './document.service';
import {
  addRequirementDataType,
  addSubmissionDataType,
  documentRequirementType,
  documentSubmissionType,
} from './document-types';

export const documentRouter: Router = express.Router();

const validName = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

documentRouter.post<
  Record<never, never>,
  { message: string; requirementId?: string },
  addRequirementDataType
>('/requirement/add', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { loanType, documentName } = req.body;
    if (
      !Object.values(loan_type).includes(loanType) ||
      !validName(documentName)
    ) {
      return res.status(400).send({
        message: `loanType must be one of ${Object.values(loan_type).join(
          ', ',
        )} and documentName is required`,
      });
    }
    try {
      const requirement = await documentModel.addRequirement({
        clientId,
        loanType,
        documentName: documentName.trim(),
      });
      await documentService.invalidateRequirementCache({ clientId, loanType });
      return res.status(201).send({
        message: 'Document requirement added',
        requirementId: requirement.requirement_id,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return res
          .status(409)
          .send({ message: 'Document requirement already exists' });
      }
      throw error;
    }
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    return res.status(500).send({ message: 'Some error occured!' });
  }
});

documentRouter.delete<{ requirementId: string }, { message: string }>(
  '/requirement/remove/:requirementId',
  fetchClient,
  async (req, res) => {
    try {
      //@ts-ignore
      const clientId = req.clientId;
      const { requirementId } = req.params;
      const requirement = await documentModel.getRequirementById({
        clientId,
        requirementId,
      });
      if (requirement === null) {
        return res
          .status(404)
          .send({ message: 'Document requirement not found' });
      }
      await documentModel.removeRequirement({ clientId, requirementId });
      await documentService.invalidateRequirementCache({
        clientId,
        loanType: requirement.loan_type,
      });
      return res.status(200).send({ message: 'Document requirement removed' });
    } catch (error) {
      logger.error(error, {
        route: req.route.path,
        //@ts-ignore
        clientId: req.clientId,
      });
      return res.status(500).send({ message: 'Some error occured!' });
    }
  },
);

documentRouter.get<
  Record<never, never>,
  { requirementsData: documentRequirementType[] } | { message: string }
>('/requirement/list', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const loanType = req.query.loanType as loan_type | undefined;
    if (
      loanType === undefined ||
      !Object.values(loan_type).includes(loanType)
    ) {
      return res.status(400).send({
        message: `loanType must be one of ${Object.values(loan_type).join(
          ', ',
        )}`,
      });
    }
    const requirementsData = await documentService.getRequirements({
      clientId,
      loanType,
    });
    return res.status(200).send({ requirementsData });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    return res.status(500).send({ message: 'Some error occured!' });
  }
});

documentRouter.post<
  { leadId: string },
  { message: string; submissionId?: string },
  addSubmissionDataType
>('/submission/add/:leadId', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { leadId } = req.params;
    const { documentName } = req.body;
    if (!validName(documentName)) {
      return res.status(400).send({ message: 'documentName is required' });
    }
    const lead = await leadsModel.getLeadById({ clientId, leadId });
    if (lead === null)
      return res.status(404).send({ message: 'Lead not found' });
    const submission = await documentModel.addSubmission({
      clientId,
      leadId,
      documentName: documentName.trim(),
    });
    return res.status(201).send({
      message: 'Document submission recorded',
      submissionId: submission.submission_id,
    });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    return res.status(500).send({ message: 'Some error occured!' });
  }
});

documentRouter.get<
  { leadId: string },
  { submissionsData: documentSubmissionType[] } | { message: string }
>('/submission/list/:leadId', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { leadId } = req.params;
    const lead = await leadsModel.getLeadById({ clientId, leadId });
    if (lead === null)
      return res.status(404).send({ message: 'Lead not found' });
    const submissionsData = await documentService.getSubmissions({
      clientId,
      leadId,
    });
    return res.status(200).send({ submissionsData });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    return res.status(500).send({ message: 'Some error occured!' });
  }
});
