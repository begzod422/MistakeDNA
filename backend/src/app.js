import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import {store} from './storage.js';
import {topicDefinitions} from './questions.js';
import {origins,production} from './config/env.js';
import {isAllowedOrigin,parseTrustProxy} from './runtime-config.js';
import {originGuard} from './middleware/security.js';
import {requireUser,teacherOnly,studentOnly} from './middleware/auth.js';
import {aiLimit} from './middleware/rateLimit.js';
import {notFound,errorHandler} from './middleware/error.js';
import {quotaService} from './services/quota.service.js';
import {alertNewAssignment} from './services/notification.service.js';
import {registerBilling} from './billing.js';
import {registerV19} from './v19-routes.js';
import apiRouter from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
  if (trustProxy !== false) app.set('trust proxy', trustProxy);
  app.use(helmet());
  app.use(cors({origin: (from, cb) => cb(null, isAllowedOrigin(from, origins, production)), credentials: true}));
  app.use(express.json({limit: '32kb'}));
  app.use(cookieParser());
  app.use('/api', originGuard);
  app.use('/api', apiRouter);

  const membershipTestMode = process.env.MISTAKEDNA_DEPLOYMENT_ENV === 'staging' && process.env.MISTAKEDNA_MEMBERSHIP_TEST_MODE === 'true';
  const billing = registerBilling(app, {store, requireUser, production, testMode: membershipTestMode, receiptParser: express.raw({type: 'application/octet-stream', limit: '5mb'})});
  quotaService.aiQuota = billing.aiQuota;
  quotaService.checkAnswerQuota = billing.checkAnswerQuota;
  registerV19(app, {store, requireUser, teacherOnly, studentOnly, topicDefinitions, alertNewAssignment, aiLimit: (req, res, next) => aiLimit(req, res, () => quotaService.aiQuota(req, res, next))});

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
