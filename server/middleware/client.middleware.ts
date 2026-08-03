import { NextFunction, Request, Response } from 'express';

/**
 * Stand-in for the real auth middleware.
 *
 * The production service resolves `clientId` (the tenant) and `user` from a
 * JWT. Authentication is out of scope for this test, so the tenant is read
 * from the `client-id` header and falls back to DEFAULT_CLIENT_ID from .env.
 * Every model call still takes `clientId`, so tenant scoping stays visible in
 * the queries — do not drop it.
 */
export const fetchClient = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const clientId =
    (req.headers['client-id'] as string) || process.env.DEFAULT_CLIENT_ID;

  if (!clientId) {
    return res.status(400).send({
      message: 'Missing client-id header and no DEFAULT_CLIENT_ID configured',
    });
  }

  //@ts-ignore
  req.clientId = clientId;

  next();
};
