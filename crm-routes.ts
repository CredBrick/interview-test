import express, { Router } from 'express';
import { approvalRouter } from './server/approval/approval.routes';

export const crmRouter: Router = express.Router();

crmRouter.use('/approval', approvalRouter);
