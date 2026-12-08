import base from './fireworm-record.config.mjs';

export default {
  ...base,
  testMatch: 'pawns_record.js',
  workers: 1,
  use: { ...base.use, trace: 'off', screenshot: 'only-on-failure' },
};
