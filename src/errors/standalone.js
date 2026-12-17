import { mountError } from './index.js';
import { scenarios } from './catalog.js';
const query = Number(new URLSearchParams(location.search).get('code'));
const code = Object.hasOwn(scenarios, query)
  ? query
  : Number(document.getElementById('diagnostic').dataset.code || 500);
document.title = 'login.example | ' + code + ': ' + scenarios[code].title;
mountError(document.getElementById('diagnostic'), { code });
