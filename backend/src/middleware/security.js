import {origins,production} from '../config/env.js';
import {isAllowedOrigin} from '../runtime-config.js';

// Cookie-based login: reject cross-origin browser mutations, even when routed through a proxy.
export function originGuard(req, res, next) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (!isAllowedOrigin(req.get('origin'), origins, production)) return res.status(403).json({error: 'Origin not allowed'});
  }
  next();
}
