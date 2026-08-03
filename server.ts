import './load-env';
import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { crmRouter } from './crm-routes';
import { connectRedis, disconnectRedis } from './redis-client';
import { prisma } from './prisma-client';
import { logger } from './logger';

const app: Express = express();
const httpServer = createServer(app);

const port = process.env.PORT || 3000;

app.set('trust proxy', true);
app.disable('x-powered-by');
app.use(helmet.hidePoweredBy());

app.use(express.json({ limit: '10mb' }));

app.use(
  cors({
    origin: (origin, callback) => callback(null, true),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'client-id'],
  }),
);

app.options('*', cors());

/* ---------------- ROUTES ---------------- */

app.get('/health', (_req, res) => {
  res.status(200).send({ message: 'ok' });
});

app.use('/crm-api', crmRouter);

/* ---------------- BOOTSTRAP ---------------- */

async function bootstrap() {
  try {
    await connectRedis();

    httpServer.listen(port, () => {
      console.log(`Backend test server is live at port ${port}`);
    });
  } catch (err) {
    logger.error(err, { source: 'server:bootstrap' });
    process.exit(1);
  }
}

bootstrap();

/* ---------------- PROCESS SAFETY NETS ---------------- */

/* eslint-disable @typescript-eslint/no-explicit-any */
process.on('unhandledRejection', (reason: any) => {
  logger.error(reason, { source: 'process:unhandledRejection' });
});

process.on('uncaughtException', (err: any) => {
  logger.error(err, { source: 'process:uncaughtException' });
  process.exit(1);
});
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ---------------- GRACEFUL SHUTDOWN ---------------- */

async function shutdown(signal: string) {
  console.log(`${signal} received`);

  //a failing teardown must not stop the rest of the shutdown
  try {
    await disconnectRedis();
  } catch (error) {
    logger.error(error, { source: 'server:shutdown:redis' });
  }

  try {
    await prisma.$disconnect();
  } catch (error) {
    logger.error(error, { source: 'server:shutdown:prisma' });
  }

  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
