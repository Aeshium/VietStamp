import app from '../server/src/app.js';

function restoreApiPath(req) {
  const rawUrl = req.url || '/';
  const queryStart = rawUrl.indexOf('?');
  const params = new URLSearchParams(queryStart === -1 ? '' : rawUrl.slice(queryStart + 1));
  if (!params.has('__path')) return;

  const path = params.get('__path') || '';
  const target = path ? `/api/${path.replace(/^\/+/, '')}` : '/api';
  params.delete('__path');
  const query = params.toString();
  req.url = query ? `${target}?${query}` : target;
}

export default function handler(req, res) {
  restoreApiPath(req);
  return app(req, res);
}
