import winston from 'winston';

const { combine, timestamp, errors, json } = winston.format;

const normalize = winston.format(info => {
  // logger.error({ event, error }) — a single non-Error object with no
  // `.message` key of its own — gets nested entirely under `info.message`
  // by winston's DerivedLogger before this format runs. Unwrap it so
  // `event`/`error`/etc land on `info` like the `logger.error(err, meta)` call
  // style does.
  if (
    info.message &&
    typeof info.message === 'object' &&
    !(info.message instanceof Error)
  ) {
    Object.assign(info, info.message);
    delete info.message;
  }

  if (info.error instanceof Error) {
    info.stack = info.stack || info.error.stack;
    info.message = info.message || info.error.message;
  }
  delete info.error;

  info.source =
    info.source || info.route || info.event || info.module || 'unknown';
  info.message = info.message || info.source;

  return info;
});

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(errors({ stack: true }), timestamp(), normalize(), json()),
  transports: [new winston.transports.Console()],
  exitOnError: false,
});
