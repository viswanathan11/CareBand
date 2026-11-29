const http = require('http');
const env = require('./config/environment');
const { disconnectDatabase } = require('./config/database');
const { initSocket } = require('./sockets/socketManager');
const app = require('./app');

const server = http.createServer(app);
initSocket(server);

server.listen(env.PORT, () => {
  console.log(`CareBand backend listening on port ${env.PORT} (${env.NODE_ENV})`);
});

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
