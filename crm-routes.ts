import express, { Router } from 'express';
import { approvalRouter } from './server/approval/approval.routes';
import { branchLimitRouter } from './server/branch-limit/branch-limit.routes';

export const crmRouter: Router = express.Router();

crmRouter.use('/approval', approvalRouter);
crmRouter.use('/branch-limit', branchLimitRouter);
