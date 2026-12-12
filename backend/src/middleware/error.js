import {bad} from '../utils/http.js';

export const notFound = (req, res) => bad(res, 404, 'Endpoint not found');
export const errorHandler = (err, req, res, next) => {
  console.error('API error:', err.message);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({error: status === 413 ? 'Receipt must be 5 MB or smaller' : 'Server error. Please try again.'});
};
