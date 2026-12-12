import 'dotenv/config';
import { loadConfig } from './config';
import { openDatabase } from './db/connection';
import { createApplication } from './app';
import { createSqliteStore } from './store/sqlite-store';

const config = loadConfig();
const db = openDatabase(config.databaseFile);
const { app } = createApplication(createSqliteStore(db), config);

const server = app.listen(config.port, () => {
  console.log(`Event ticket booking API listening on http://localhost:${config.port}`);
  console.log(`Database: ${config.databaseFile}`);
});

/** Close the database cleanly so WAL files are flushed on shutdown. */
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
