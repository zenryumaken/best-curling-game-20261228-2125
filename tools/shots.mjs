// Render the four judge screenshots from the deterministic ?shot=
// scenes in headless Chromium at 1280x800, converted to JPEG under
// the 256 KiB dossier cap. Usage: node tools/shots.mjs
import { createServer } from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const repo = fileURLToPath(new URL('..', import.meta.url));
const gameRoot = join(repo, 'game');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url || '/', 'http://x').pathname);
    if (path === '/') path = '/index.html';
    const body = await readFile(join(gameRoot, normalize(path).replace(/^(\.\.[/\\])+/, '')));
    res.writeHead(200, { 'content-type': mime[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const chrome = join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const shots = JSON.parse(await readFile(join(repo, 'shots.json'), 'utf8'));
await mkdir(join(repo, 'screenshots'), { recursive: true });

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(chrome, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    const timer = setTimeout(() => { p.kill(); reject(new Error('chrome timeout')); }, 60000);
    p.on('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(err);
      else reject(new Error(`chrome exit ${code}: ${err.slice(-800)}`));
    });
  });
}

for (const shot of shots) {
  const png = join(repo, 'screenshots', shot.name.replace(/\.jpg$/, '.png'));
  const jpg = join(repo, 'screenshots', shot.name);
  const log = await run([
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--window-size=1280,800', '--virtual-time-budget=4000',
    '--enable-logging=stderr', '--v=0',
    `--screenshot=${png}`,
    `http://127.0.0.1:${port}/index.html${shot.query}`,
  ]);
  const consoleErrors = log.split('\n').filter((l) => /CONSOLE.*(error|Error|Uncaught)/.test(l));
  if (consoleErrors.length) console.error(shot.name, 'console:', consoleErrors.join(' | '));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '5', jpg]);
  execFileSync('rm', [png]);
  const { size } = await stat(jpg);
  console.log(shot.name, size, 'bytes');
  if (size > 262144) throw new Error(`${shot.name} over 256 KiB cap`);
}
server.close();
