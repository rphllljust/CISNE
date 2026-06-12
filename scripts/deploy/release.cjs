const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '../..');
const envFile = path.join(rootDir, '.env.production');
const composeFile = 'docker-compose.prod.yml';

function run(command, args, options = {}) {
  execFileSync(command, args, {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
    ...options
  });
}

function readEnvValue(name, fallback = '') {
  if (!fs.existsSync(envFile)) {
    return fallback;
  }

  const contents = fs.readFileSync(envFile, 'utf8');
  const match = contents
    .split(/\r?\n/)
    .find((line) => line.trim().startsWith(`${name}=`));

  if (!match) {
    return fallback;
  }

  const value = match.split('=').slice(1).join('=').trim();
  return value || fallback;
}

async function checkHealth(hostHeader) {
  await new Promise((resolve, reject) => {
    const req = http.get(
      {
        hostname: '127.0.0.1',
        port: 80,
        path: '/health',
        headers: {
          Host: hostHeader
        }
      },
      (res) => {
        res.resume();
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 400) {
          resolve();
          return;
        }
        reject(new Error(`Health check returned ${res.statusCode}`));
      }
    );

    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy(new Error('Health check timeout'));
    });
  });
}

async function main() {
  if (!fs.existsSync(envFile)) {
    throw new Error('.env.production nao encontrado');
  }

  const appDomain = readEnvValue('APP_DOMAIN', 'localhost');

  run('docker', ['compose', '--env-file', envFile, '-f', composeFile, 'config']);
  run('docker', ['compose', '--env-file', envFile, '-f', composeFile, 'build', '--pull']);
  run('docker', ['compose', '--env-file', envFile, '-f', composeFile, 'up', '-d', 'postgres']);
  run('docker', ['compose', '--env-file', envFile, '-f', composeFile, 'run', '--rm', 'migrate']);
  run('docker', ['compose', '--env-file', envFile, '-f', composeFile, 'up', '-d', 'api', 'frontend', 'edge']);

  await checkHealth(appDomain);

  run('docker', ['compose', '--env-file', envFile, '-f', composeFile, 'run', '--rm', 'smoke']);
  run('docker', ['compose', '--env-file', envFile, '-f', composeFile, 'ps']);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
