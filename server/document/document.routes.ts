import express, { Router } from 'express';
import { loan_type } from '@prisma/client';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { leadsModel } from '../leads/leads.model';
import { documentModel } from './document.model';
import { documentService } from './document.service';
import {
  AddRequiredDocInput,
  RemoveRequiredDocInput,
  SubmitLeadDocInput,
} from './document-types';

export const documentRouter: Router = express.Router();

const VALID_LOAN_TYPES: loan_type[] = ['payday', 'emi'];

// Add a required document for a loan type
documentRouter.post<
  Record<never, never>,
  { message: string; requiredDocuments?: string[] } | { message: string },
  AddRequiredDocInput
>('/requirement/add', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { loanType, documentName } = req.body;

    if (!loanType || !VALID_LOAN_TYPES.includes(loanType)) {
      return res.status(400).send({
        message: `loanType is required and must be one of ${VALID_LOAN_TYPES.join(', ')}`,
      });
    }

    if (!documentName || typeof documentName !== 'string' || !documentName.trim()) {
      return res
        .status(400)
        .send({ message: 'documentName is required and must be a non-empty string' });
    }

    const cleanDocName = documentName.trim().toLowerCase();

    await documentModel.addRequiredDocument({
      loanType,
      documentName: cleanDocName,
      clientId,
    });

    await documentService.invalidateRequiredDocCache({ loanType, clientId });

    const updatedList = await documentService.getRequiredDocuments({
      loanType,
      clientId,
    });

    res.status(200).send({
      message: `Required document '${cleanDocName}' added for loan type '${loanType}'`,
      requiredDocuments: updatedList,
    });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

// Remove a required document from a loan type
documentRouter.delete<
  Record<never, never>,
  { message: string; requiredDocuments?: string[] } | { message: string },
  RemoveRequiredDocInput
>('/requirement/remove', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { loanType, documentName } = req.body;

    if (!loanType || !VALID_LOAN_TYPES.includes(loanType)) {
      return res.status(400).send({
        message: `loanType is required and must be one of ${VALID_LOAN_TYPES.join(', ')}`,
      });
    }

    if (!documentName || typeof documentName !== 'string' || !documentName.trim()) {
      return res
        .status(400)
        .send({ message: 'documentName is required and must be a non-empty string' });
    }

    const cleanDocName = documentName.trim().toLowerCase();

    const existingDocs = await documentService.getRequiredDocuments({
      loanType,
      clientId,
    });

    if (!existingDocs.includes(cleanDocName)) {
      return res.status(404).send({
        message: `Required document '${cleanDocName}' not found for loan type '${loanType}'`,
      });
    }

    await documentModel.removeRequiredDocument({
      loanType,
      documentName: cleanDocName,
      clientId,
    });

    await documentService.invalidateRequiredDocCache({ loanType, clientId });

    const updatedList = await documentService.getRequiredDocuments({
      loanType,
      clientId,
    });

    res.status(200).send({
      message: `Required document '${cleanDocName}' removed from loan type '${loanType}'`,
      requiredDocuments: updatedList,
    });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

// List required documents for a loan type
documentRouter.get('/requirement/list', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const loanType = req.query.loanType as loan_type;

    if (!loanType || !VALID_LOAN_TYPES.includes(loanType)) {
      return res.status(400).send({
        message: `loanType query parameter is required and must be one of ${VALID_LOAN_TYPES.join(', ')}`,
      });
    }

    const requiredDocuments = await documentService.getRequiredDocuments({
      loanType,
      clientId,
    });

    res.status(200).send({
      loanType,
      requiredDocuments,
      count: requiredDocuments.length,
    });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

// Record a submitted document against a lead
documentRouter.post<
  Record<never, never>,
  { message: string; submittedDocuments?: string[] } | { message: string },
  SubmitLeadDocInput
>('/submit', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { leadId, documentName } = req.body;

    if (!leadId || typeof leadId !== 'string') {
      return res.status(400).send({ message: 'leadId is required' });
    }

    if (!documentName || typeof documentName !== 'string' || !documentName.trim()) {
      return res
        .status(400)
        .send({ message: 'documentName is required and must be a non-empty string' });
    }

    const lead = await leadsModel.getLeadById({ leadId, clientId });

    if (!lead) {
      return res.status(404).send({ message: 'Lead not found' });
    }

    const cleanDocName = documentName.trim().toLowerCase();

    await documentModel.submitLeadDocument({
      leadId,
      documentName: cleanDocName,
      clientId,
    });

    const submittedDocuments = await documentService.getSubmittedDocuments({
      leadId,
      clientId,
    });

    res.status(200).send({
      message: `Document '${cleanDocName}' recorded for lead '${leadId}'`,
      submittedDocuments,
    });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

// List submitted documents for a lead
documentRouter.get('/lead/:leadId', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { leadId } = req.params;

    const lead = await leadsModel.getLeadById({ leadId, clientId });

    if (!lead) {
      return res.status(404).send({ message: 'Lead not found' });
    }

    const submittedDocuments = await documentService.getSubmittedDocuments({
      leadId,
      clientId,
    });

    res.status(200).send({
      leadId,
      submittedDocuments,
      count: submittedDocuments.length,
    });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});
