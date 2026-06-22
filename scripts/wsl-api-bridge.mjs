/**
 * Forwards localhost:4000 (Windows) → WSL Phoenix API.
 * Required for Android `adb reverse tcp:4000 tcp:4000` when the API runs in WSL.
 */
import net from 'node:net';

const listenHost = process.env.ZENY_BRIDGE_HOST ?? '127.0.0.1';
const listenPort = Number(process.env.ZENY_BRIDGE_PORT ?? 4000);
const targetHost = process.env.ZENY_WSL_API_HOST ?? '172.29.84.243';
const targetPort = Number(process.env.ZENY_WSL_API_PORT ?? 4000);

const server = net.createServer((client) => {
  client.setNoDelay(true);
  client.setKeepAlive(true, 15_000);

  const upstream = net.connect({ port: targetPort, host: targetHost, noDelay: true });
  upstream.setKeepAlive(true, 15_000);

  const closeBoth = () => {
    client.destroy();
    upstream.destroy();
  };

  upstream.on('error', (error) => {
    console.error('[zeny-api-bridge] upstream error:', error.message);
    closeBoth();
  });
  client.on('error', (error) => {
    console.error('[zeny-api-bridge] client error:', error.message);
    closeBoth();
  });

  upstream.on('connect', () => {
    client.pipe(upstream);
    upstream.pipe(client);
  });
});

server.on('error', (error) => {
  console.error(`[zeny-api-bridge] failed on ${listenHost}:${listenPort}`, error.message);
  process.exit(1);
});

server.listen(listenPort, listenHost, () => {
  console.log(
    `[zeny-api-bridge] ${listenHost}:${listenPort} → ${targetHost}:${targetPort}`,
  );
});
