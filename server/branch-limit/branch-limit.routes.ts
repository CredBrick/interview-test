import express, { Router } from 'express';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { branchLimitModel } from './branch-limit.model';
import { branchLimitService } from './branch-limit.service';
import { branchLimitInput, branchLimitResponse } from './branch-limit-types';

export const branchLimitRouter: Router = express.Router();

const validBranch = (branch: unknown): branch is string =>
  typeof branch === 'string' && branch.trim().length > 0;

branchLimitRouter.post<Record<never, never>, { message: string }, branchLimitInput>(
  '/set',
  fetchClient,
  async (req, res) => {
    try {
      //@ts-ignore
      const clientId = req.clientId;
      const { branch, limit } = req.body;
      if (
        !validBranch(branch) ||
        typeof limit !== 'number' ||
        !Number.isFinite(limit) ||
        limit < 0
      ) {
        return res
          .status(400)
          .send({ message: 'branch and a non-negative limit are required' });
      }
      await branchLimitModel.setLimit({
        clientId,
        branch: branch.trim(),
        limit,
      });
      return res.status(200).send({ message: 'Branch limit set' });
    } catch (error) {
      logger.error(error, {
        route: req.route.path, //@ts-ignore
        clientId: req.clientId,
      });
      return res.status(500).send({ message: 'Some error occured!' });
    }
  },
);

branchLimitRouter.delete<{ branch: string }, { message: string }>(
  '/remove/:branch',
  fetchClient,
  async (req, res) => {
    try {
      //@ts-ignore
      const clientId = req.clientId;
      const branch = req.params.branch;
      const limit = await branchLimitModel.getLimit({ clientId, branch });
      if (limit === null)
        return res.status(404).send({ message: 'Branch limit not found' });
      await branchLimitModel.removeLimit({ clientId, branch });
      return res.status(200).send({ message: 'Branch limit removed' });
    } catch (error) {
      logger.error(error, {
        route: req.route.path, //@ts-ignore
        clientId: req.clientId,
      });
      return res.status(500).send({ message: 'Some error occured!' });
    }
  },
);

branchLimitRouter.get<
  { branch: string },
  branchLimitResponse | { message: string }
>('/get/:branch', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const response = await branchLimitService.getLimitWithTotal({
      clientId,
      branch: req.params.branch,
    });
    if (response === null)
      return res.status(404).send({ message: 'Branch limit not found' });
    return res.status(200).send(response);
  } catch (error) {
    logger.error(error, {
      route: req.route.path, //@ts-ignore
      clientId: req.clientId,
    });
    return res.status(500).send({ message: 'Some error occured!' });
  }
});

branchLimitRouter.get<Record<never, never>, branchLimitResponse[] | { message: string }>(
  '/list',
  fetchClient,
  async (req, res) => {
    try {
      //@ts-ignore
      const clientId = req.clientId;
      const limits = await branchLimitModel.listLimits({ clientId });
      const { start, end } = branchLimitService.monthBounds();
      const response = await Promise.all(
        limits.map(async limit => ({
          branch: limit.branch,
          limit: limit.limit_amount,
          monthTotal: await branchLimitModel.getMonthTotal({
            clientId,
            branch: limit.branch,
            start,
            end,
          }),
        })),
      );
      return res.status(200).send(response);
    } catch (error) {
      logger.error(error, {
        route: req.route.path, //@ts-ignore
        clientId: req.clientId,
      });
      return res.status(500).send({ message: 'Some error occured!' });
    }
  },
);
