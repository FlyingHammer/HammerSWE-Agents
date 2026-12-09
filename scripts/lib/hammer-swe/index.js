'use strict';
const setup = require('./setup');
const store = require('./store');
module.exports = { setup: setup.setup, create: store.create, load: store.load, act: store.act,
  check: require('./evidence').check, codeIdentity: require('./artifacts').codeIdentity };
