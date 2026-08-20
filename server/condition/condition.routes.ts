import express, { Router } from 'express';
import { condition_operator } from '@prisma/client';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { conditionModel } from './condition.model';
import { conditionService } from './condition.service';
import { addConditionDataType, getConditionType } from './condition-types';

export const conditionRouter: Router = express.Router();

conditionRouter.post<
  Record<never, never>,
  { message: string; conditionId?: string },
  addConditionDataType
>('/add', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;

    const { field, operator, value, description, isActive } = req.body;

    if (!conditionService.COMPARABLE_FIELDS.includes(field)) {
      return res.status(400).send({
        message: `field must be one of ${conditionService.COMPARABLE_FIELDS.join(
          ', ',
        )}`,
      });
    }

    if (!Object.values(condition_operator).includes(operator)) {
      return res.status(400).send({
        message: `operator must be one of ${Object.values(condition_operator).join(
          ', ',
        )}`,
      });
    }

    if (typeof value !== 'number' || Number.isNaN(value)) {
      return res.status(400).send({ message: 'value must be a number' });
    }

    if (description !== undefined && typeof description !== 'string') {
      return res.status(400).send({ message: 'description must be a string' });
    }

    if (isActive !== undefined && typeof isActive !== 'boolean') {
      return res.status(400).send({ message: 'isActive must be a boolean' });
    }

    const condition = await conditionModel.addCondition({
      field,
      operator,
      value,
      description,
      isActive,
      clientId,
    });

    await conditionService.invalidateConditionCache({ clientId });

    res
      .status(201)
      .send({ message: 'Condition added', conditionId: condition.condition_id });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

conditionRouter.get<
  Record<never, never>,
  { conditionsData: getConditionType[] } | { message: string }
>('/list', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const activeOnly = req.query.active === 'true';

    const conditionsData = await conditionService.getConditions({
      clientId,
      activeOnly,
    });

    res.status(200).send({ conditionsData });
  } catch (error) {
    logger.error(error, {
      route: req.route.path,
      //@ts-ignore
      clientId: req.clientId,
    });
    res.status(500).send({ message: 'Some error occured!' });
  }
});

conditionRouter.delete<{ conditionId: string }, { message: string }>(
  '/remove/:conditionId',
  fetchClient,
  async (req, res) => {
    try {
      const { conditionId } = req.params;
      //@ts-ignore
      const clientId = req.clientId;

      const condition = await conditionModel.getConditionById({
        conditionId,
        clientId,
      });

      if (condition === null) {
        return res.status(404).send({ message: 'Condition not found' });
      }

      await conditionModel.removeCondition({ conditionId, clientId });

      await conditionService.invalidateConditionCache({ clientId });

      res.status(200).send({ message: 'Condition removed' });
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
