import { spawn } from 'node:child_process';
import net from 'node:net';

const isWindows = process.platform === 'win32';
const npmCommand = isWindows ? 'npm.cmd' : 'npm';

function canListen(port) {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.once('error', () => {
      resolve(false);
    });
    server.once('listening', () => {
      server.close(() => {
        resolve(true);
      });
    });
    server.listen(port, '127.0.0.1');
  });
}

async function findAvailablePort(preferredPort) {
  let port = preferredPort;

  while (!(await canListen(port))) {
    port += 1;
  }

  return port;
}

function pipeChildOutput(name, child) {
  child.stdout?.on('data', (chunk) => {
    process.stdout.write(chunk);
  });
  child.stderr?.on('data', (chunk) => {
    process.stderr.write(`[${name}] ${chunk}`);
  });
}

function createChild(name, args, env) {
  const command = isWindows ? `${npmCommand} ${args.join(' ')}` : npmCommand;
  const commandArgs = isWindows ? [] : args;
  const child = spawn(command, commandArgs, {
    cwd: process.cwd(),
    env,
    shell: isWindows,
    stdio: ['inherit', 'pipe', 'pipe']
  });

  pipeChildOutput(name, child);

  child.on('exit', (code, signal) => {
    if (signal) {
      console.error(`[${name}] exited with signal ${signal}`);
      shutdown(signal);
      return;
    }

    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
      process.exitCode = code;
      shutdown();
    }
  });

  child.on('error', (error) => {
    console.error(`[${name}] failed to start: ${error.message}`);
    process.exitCode = 1;
    shutdown();
  });

  return child;
}

let stopping = false;
const children = [];

function shutdown(signal = 'SIGTERM') {
  if (stopping) {
    return;
  }

  stopping = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
}

const preferredBackendPort = Number.parseInt(process.env.PORT ?? '3000', 10);
const backendPort = await findAvailablePort(
  Number.isNaN(preferredBackendPort) ? 3000 : preferredBackendPort
);
const backendTarget = `http://localhost:${backendPort}`;
const childEnv = {
  ...process.env,
  PORT: String(backendPort),
  VITE_API_PROXY_TARGET: process.env.VITE_API_PROXY_TARGET ?? backendTarget
};

if (backendPort !== preferredBackendPort) {
  console.log(
    `[dev] port ${preferredBackendPort} is busy, using backend port ${backendPort}`
  );
}

console.log(`[dev] API proxy target: ${childEnv.VITE_API_PROXY_TARGET}`);

children.push(createChild('backend', ['run', 'dev:backend'], childEnv));
children.push(createChild('frontend', ['run', 'dev:frontend'], childEnv));

process.on('SIGINT', () => {
  shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  shutdown('SIGTERM');
});
