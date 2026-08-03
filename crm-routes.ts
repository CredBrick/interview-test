import express, { Router } from 'express';
import { approvalRouter } from './server/approval/approval.routes';
import { conditionsRouter } from './server/conditions/conditions.routes';

export const crmRouter: Router = express.Router();

crmRouter.use('/approval', approvalRouter);
crmRouter.use('/conditions', conditionsRouter);
