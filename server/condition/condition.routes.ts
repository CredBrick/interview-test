import express, { Router } from 'express';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { conditionModel } from './condition.model';
import { conditionService } from './condition.service';
import { addConditionDataType, ConditionOperator } from './condition-types';

export const conditionRouter: Router = express.Router();

const VALID_OPERATORS: ConditionOperator[] = [
  'gt',
  'gte',
  'lt',
  'lte',
  'eq',
  'neq',
];

// Add a new condition rule
conditionRouter.post<
  Record<never, never>,
  { message: string; condition?: unknown } | { message: string },
  addConditionDataType
>('/add', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;
    const { fieldName, operator, value, description } = req.body;

    if (!fieldName || typeof fieldName !== 'string' || !fieldName.trim()) {
      return res
        .status(400)
        .send({ message: 'fieldName is required and must be a string' });
    }

    if (!VALID_OPERATORS.includes(operator)) {
      return res.status(400).send({
        message: `operator must be one of ${VALID_OPERATORS.join(', ')}`,
      });
    }

    if (value === undefined || value === null || String(value).trim() === '') {
      return res
        .status(400)
        .send({ message: 'value is required and cannot be empty' });
    }

    const newCondition = await conditionModel.addCondition({
      fieldName: fieldName.trim(),
      operator,
      value: String(value).trim(),
      description: description ? String(description).trim() : undefined,
      clientId,
    });

    await conditionService.invalidateConditionCache({ clientId });

    res.status(200).send({
      message: 'Condition added successfully',
      condition: {
        id: newCondition.condition_id,
        fieldName: newCondition.field_name,
        operator: newCondition.operator,
        value: newCondition.value,
        description: newCondition.description || undefined,
        createdAt: newCondition.created_at,
      },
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

// Remove an existing condition
conditionRouter.delete<{ conditionId: string }, { message: string }>(
  '/delete/:conditionId',
  fetchClient,
  async (req, res) => {
    try {
      const { conditionId } = req.params;
      //@ts-ignore
      const clientId = req.clientId;

      const existingCondition = await conditionModel.getConditionById({
        conditionId,
        clientId,
      });

      if (!existingCondition) {
        return res.status(404).send({ message: 'Condition not found' });
      }

      await conditionModel.removeCondition({ conditionId, clientId });
      await conditionService.invalidateConditionCache({ clientId });

      res.status(200).send({ message: 'Condition removed successfully' });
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

// List active conditions for a client
conditionRouter.get('/get-all', fetchClient, async (req, res) => {
  try {
    //@ts-ignore
    const clientId = req.clientId;

    const conditions = await conditionService.getActiveConditions({
      clientId,
    });

    res.status(200).send({
      conditions,
      count: conditions.length,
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
