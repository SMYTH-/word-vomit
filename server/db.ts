import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const directory = resolve(process.env.RAILWAY_VOLUME_MOUNT_PATH || process.env.DATA_DIR || './data');
mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(resolve(directory, 'rooms.sqlite'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS rooms (
 code TEXT PRIMARY KEY NOT NULL,
 state TEXT NOT NULL,
 version INTEGER DEFAULT 0 NOT NULL,
 updated INTEGER NOT NULL
);`);
type Value = string | number | null;
export const env = { DB: {
 prepare(sql: string) {
   const statement = db.prepare(sql);
   return {
     bind(...params: Value[]) {
       return {
         async first<T>() { return (statement.get(...params) || null) as T | null; },
         async run() { return { meta: { changes: Number(statement.run(...params).changes) } }; }
       };
     }
   };
 }
}};
const cleanup = () => db.prepare('DELETE FROM rooms WHERE updated < ?').run(Date.now() - 86400000);
cleanup();
setInterval(cleanup, 3600000).unref();
