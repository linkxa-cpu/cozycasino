// everything online lives in server/api.js
import { api } from '../../server/api.js';
export const onRequest = c => api(c.request, c.env, c.params.path || []);
