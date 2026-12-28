'use strict';
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

module.exports = {
  ROOT_DIR,
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
  ASSETS_DIR: path.join(ROOT_DIR, 'assets'),
  DATA_LOCAL_DIR: path.join(ROOT_DIR, 'datos-locales'),
};
