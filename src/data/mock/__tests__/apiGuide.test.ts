/* eslint-disable @typescript-eslint/no-require-imports */
// Node built-ins: this test only runs under Jest, so no @types/node in the app tsconfig.
declare const require: (m: string) => any;
declare const __dirname: string;
const fs = require('fs');
const path = require('path');
import { allRoutes } from '../handlers';

const guide = fs.readFileSync(path.join(__dirname, '../../../../docs/API_SWAP_GUIDE.md'), 'utf8');

describe('docs/API_SWAP_GUIDE.md', () => {
  it('lists every endpoint the mock server implements', () => {
    const missing = allRoutes.filter(r => !guide.includes(`| ${r.method} | \`${r.path}\` |`)).map(r => `${r.method} ${r.path}`);
    expect(missing).toEqual([]);
  });
});
