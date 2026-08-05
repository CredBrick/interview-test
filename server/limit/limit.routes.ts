import express, { Router } from 'express';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { limitModel } from './limit.model';
import { limitService } from './limit.service';

export const limitRouter: Router = express.Router();

// Set or update monthly limit for a branch
limitRouter.post('/set', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { branch, monthlyLimit } = req.body;

    if (!branch || typeof branch !== 'string' || !branch.trim()) {
      return res.status(400).send({
        message: 'branch is required and must be a non-empty string',
      });
    }

    if (
      monthlyLimit === undefined ||
      typeof monthlyLimit !== 'number' ||
      monthlyLimit <= 0
    ) {
      return res.status(400).send({
        message: 'monthlyLimit is required and must be a positive number',
      });
    }

    const cleanBranch = branch.trim();

    const record = await limitModel.setBranchLimit({
      branch: cleanBranch,
      monthlyLimit,
      clientId,
    });

    await limitService.invalidateBranchLimitCache({
      branch: cleanBranch,
      clientId,
    });

    const currentMonthTotal = await limitService.getMonthlyApprovedSum({
      branch: cleanBranch,
      clientId,
    });

    res.status(200).send({
      message: `Monthly limit of ${monthlyLimit} set for branch '${cleanBranch}'`,
      limit: record,
      currentMonthTotal,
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

// Remove monthly limit for a branch
limitRouter.delete('/remove', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { branch } = req.body;

    if (!branch || typeof branch !== 'string' || !branch.trim()) {
      return res.status(400).send({
        message: 'branch is required and must be a non-empty string',
      });
    }

    const cleanBranch = branch.trim();

    const removed = await limitModel.removeBranchLimit({
      branch: cleanBranch,
      clientId,
    });

    if (!removed) {
      return res.status(404).send({
        message: `No monthly limit configured for branch '${cleanBranch}'`,
      });
    }

    await limitService.invalidateBranchLimitCache({
      branch: cleanBranch,
      clientId,
    });

    res.status(200).send({
      message: `Monthly limit removed for branch '${cleanBranch}'`,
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

// Get limit and current month total for one branch
limitRouter.get('/get/:branch', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { branch } = req.params;

    if (!branch || typeof branch !== 'string' || !branch.trim()) {
      return res.status(400).send({
        message: 'branch parameter is required',
      });
    }

    const cleanBranch = branch.trim();

    const limitRecord = await limitService.getBranchLimit({
      branch: cleanBranch,
      clientId,
    });

    const currentMonthTotal = await limitService.getMonthlyApprovedSum({
      branch: cleanBranch,
      clientId,
    });

    res.status(200).send({
      branch: cleanBranch,
      monthlyLimit: limitRecord ? limitRecord.monthlyLimit : null,
      currentMonthTotal,
      hasLimit: limitRecord !== null,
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

// List all branch limits for a client
limitRouter.get('/list', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;

    const limits = await limitModel.listBranchLimits({ clientId });

    res.status(200).send({
      limits,
      count: limits.length,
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
