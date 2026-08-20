import express, { Router } from 'express';
import { approvalRouter } from './server/approval/approval.routes';
import { branchLimitRouter } from './server/branch-limit/branch-limit.routes';
import { conditionRouter } from './server/condition/condition.routes';
import { documentRouter } from './server/document/document.routes';

export const crmRouter: Router = express.Router();

crmRouter.use('/approval', approvalRouter);
crmRouter.use('/branch-limit', branchLimitRouter);
crmRouter.use('/condition', conditionRouter);
crmRouter.use('/document', documentRouter);
