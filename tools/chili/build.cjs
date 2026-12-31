const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const license = fs.readFileSync(path.join(__dirname, 'node_modules/three/LICENSE'), 'utf8');
const result = esbuild.buildSync({
  absWorkingDir: __dirname,
  entryPoints: ['pep.js'],
  bundle: true,
  target: 'es2020',
  minify: true,
  write: false,
});
const banner = '/*! ' + license + ' */\n';
fs.writeFileSync(path.join(__dirname, '../../public/chili.js'), banner + result.outputFiles[0].text);
