import express, { Router } from 'express';
import { logger } from '../../logger';
import { fetchClient } from '../middleware/client.middleware';
import { conditionsModel } from './conditions.model';

export const conditionsRouter: Router = express.Router();

const VALID_OPERATORS = ['>', '>=', '<', '<=', '==', '!='];
const VALID_FIELDS = ['roi', 'tenure', 'loan_amt_approved', 'cibil', 'monthly_income'];

// add a new condition for a client
conditionsRouter.post<Record<never, never>, { message: string }>(
  '/add',
  fetchClient,
  async (req, res) => {
    try {
      //@ts-ignore
      const clientId = req.clientId;
      const { field, operator, value } = req.body;

      if (!field || typeof field !== 'string' || !VALID_FIELDS.includes(field)) {
        return res.status(400).send({
          message: `field must be one of: ${VALID_FIELDS.join(', ')}`,
        });
      }

      if (!operator || !VALID_OPERATORS.includes(operator)) {
        return res.status(400).send({
          message: `operator must be one of: ${VALID_OPERATORS.join(', ')}`,
        });
      }

      if (typeof value !== 'number') {
        return res.status(400).send({ message: 'value must be a number' });
      }

      await conditionsModel.addCondition({ 
        clientId, 
        field: field as import('./conditions.model').conditionField, 
        operator: operator as import('./conditions.model').conditionOperator, 
        value 
      });

      res.status(200).send({ message: 'Condition added' });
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

// delete a condition by ID
conditionsRouter.delete<{ conditionId: string }, { message: string }>(
  '/remove/:conditionId',
  fetchClient,
  async (req, res) => {
    try {
      const { conditionId } = req.params;
      //@ts-ignore
      const clientId = req.clientId;

      const existing = await conditionsModel.getConditionById({ conditionId, clientId });

      if (existing === null) {
        return res.status(404).send({ message: 'Condition not found' });
      }

      await conditionsModel.deleteCondition({ conditionId, clientId });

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

// list all conditions for a client
conditionsRouter.get<Record<never, never>, { conditions: object[] } | { message: string }>(
  '/list',
  fetchClient,
  async (req, res) => {
    try {
      //@ts-ignore
      const clientId = req.clientId;

      const conditions = await conditionsModel.getConditions({ clientId });

      res.status(200).send({ conditions });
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

