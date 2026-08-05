import express, { Router } from 'express';
import { approvalRouter } from './server/approval/approval.routes';
import { conditionRouter } from './server/condition/condition.routes';
import { documentRouter } from './server/document/document.routes';
import { limitRouter } from './server/limit/limit.routes';

export const crmRouter: Router = express.Router();

crmRouter.use('/approval', approvalRouter);
crmRouter.use('/condition', conditionRouter);
crmRouter.use('/document', documentRouter);
crmRouter.use('/limit', limitRouter);
