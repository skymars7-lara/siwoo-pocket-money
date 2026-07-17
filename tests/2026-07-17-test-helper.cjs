const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

exports.loadGasFunctions = () => {
  const sandbox = { console, Date, Math, JSON, Intl };
  vm.createContext(sandbox);
  const sourcePath = path.join(__dirname, '..', 'src', '2026-07-17-Code.gs');
  vm.runInContext(fs.readFileSync(sourcePath, 'utf8'), sandbox);
  return sandbox;
};
