import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

const distHtmlPath = path.join(distDir, 'index.html');
let html = fs.readFileSync(distHtmlPath, 'utf8');

const cssMatch = html.match(/<link[^>]+rel="stylesheet"[^>]+href="\/?(assets\/[^"]+\.css)"[^>]*>/i);
const jsMatch = html.match(/<script[^>]+src="\/?(assets\/[^"]+\.js)"[^>]*><\/script>/i);

if (!cssMatch || !jsMatch) {
  throw new Error('Could not locate built CSS or JS assets in dist/index.html');
}

const cssContent = fs.readFileSync(path.join(distDir, cssMatch[1]), 'utf8');
let jsContent = fs.readFileSync(path.join(distDir, jsMatch[1]), 'utf8');

// Inline any binary image assets (e.g. squad.jpg) as base64 data URIs so file:// has zero WebGL CORS taint!
const mimeMap = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

if (fs.existsSync(assetsDir)) {
  for (const file of fs.readdirSync(assetsDir)) {
    const ext = path.extname(file).toLowerCase();
    if (mimeMap[ext]) {
      const base64 = fs.readFileSync(path.join(assetsDir, file)).toString('base64');
      const dataUri = `data:${mimeMap[ext]};base64,${base64}`;
      jsContent = jsContent.split(`/assets/${file}`).join(dataUri);
      jsContent = jsContent.split(`assets/${file}`).join(dataUri);
      console.log(`Inlined media asset into standalone HTML: ${file}`);
    }
  }
}

const safeCss = cssContent.replace(/<\/style/gi, '<\\/style');
const safeJs = jsContent.replace(/<\/script/gi, '<\\/script');

html = html.replace(jsMatch[0], '');
html = html.replace(cssMatch[0], () => `<style>${safeCss}</style>`);
html = html.replace('</body>', () => `<script type="module">\n${safeJs}\n</script>\n  </body>`);

const outPath = path.join(rootDir, 'abrir-no-navegador.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Standalone file generated: ${outPath} (${(html.length / 1024).toFixed(1)} KB)`);
console.log('Root before script:', html.indexOf('<div id="root"></div>') < html.indexOf('<script type="module">'));
console.log('Remaining /assets/ refs:', (html.match(/\/assets\//g) || []).length);
