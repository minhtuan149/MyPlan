import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(
  readFileSync(new URL('../src/lib/db.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } }
).outputText;

function loadDatabase(pool) {
  const compiledModule = { exports: {} };
  runInNewContext(source, {
    module: compiledModule,
    exports: compiledModule.exports,
    process: { env: {} },
    require(name) {
      assert.equal(name, '@vercel/postgres');
      return { db: pool };
    },
  });
  return compiledModule.exports;
}

function createPool(onQuery = async () => ({ rows: [] })) {
  const clients = [];
  return {
    clients,
    async connect() {
      const client = {
        queries: [],
        releases: [],
        async query(text, params) {
          client.queries.push(text);
          return onQuery(text, params);
        },
        release(discard) {
          client.releases.push(discard);
        },
      };
      clients.push(client);
      return client;
    },
  };
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

test('concurrent first queries wait for committed schema and later queries reuse it', async () => {
  const committing = deferred();
  const commit = deferred();
  const pool = createPool(async (text, params) => {
    if (text === 'COMMIT') {
      committing.resolve();
      await commit.promise;
    }
    return { rows: params || [] };
  });
  const database = loadDatabase(pool);
  const queries = Promise.all([
    database.query('SELECT id FROM users WHERE email = $1', ['first@example.test']),
    database.query('SELECT id FROM users WHERE email = $1', ['second@example.test']),
  ]);
  await committing.promise;
  assert.equal(pool.clients.length, 1, 'queries must not acquire clients before initialization commits');
  commit.resolve();
  assert.deepEqual(await queries, [
    { rows: ['first@example.test'] },
    { rows: ['second@example.test'] },
  ]);
  await database.query('SELECT id FROM users');
  assert.equal(pool.clients.filter((client) => client.queries.includes('BEGIN')).length, 1);
  assert.ok(pool.clients.every((client) => client.releases.length === 1));
});

test('failed schema creation rolls back, blocks the query, and can retry', async () => {
  const failure = new Error('temporary schema failure');
  let failOnce = true;
  const pool = createPool(async (text) => {
    if (text.includes('CREATE TABLE') && failOnce) {
      failOnce = false;
      throw failure;
    }
    return { rows: [] };
  });
  const database = loadDatabase(pool);
  await assert.rejects(database.query('SELECT id FROM users'), (error) => error === failure);
  assert.equal(pool.clients.length, 1);
  assert.ok(pool.clients[0].queries.includes('ROLLBACK'));
  assert.ok(!pool.clients[0].queries.includes('COMMIT'));
  assert.deepEqual(pool.clients[0].releases, [false]);
  await database.query('SELECT id FROM users');
  assert.ok(pool.clients[1].queries.includes('COMMIT'));
  assert.equal(pool.clients.length, 3);
});

test('a connection failure does not permanently poison initialization', async () => {
  const pool = createPool();
  const connect = pool.connect;
  let failOnce = true;
  pool.connect = async () => {
    if (failOnce) {
      failOnce = false;
      throw new Error('temporary connection failure');
    }
    return connect();
  };
  const database = loadDatabase(pool);
  await assert.rejects(database.ensureDatabase(), /temporary connection failure/);
  await database.query('SELECT id FROM users');
  assert.ok(pool.clients[0].queries.includes('COMMIT'));
});

test('failed rollback discards the connection and preserves the original error', async () => {
  const failure = new Error('connection lost during schema creation');
  const pool = createPool(async (text) => {
    if (text.includes('CREATE TABLE')) throw failure;
    if (text === 'ROLLBACK') throw new Error('connection closed');
    return { rows: [] };
  });
  const database = loadDatabase(pool);
  await assert.rejects(database.ensureDatabase(), (error) => error === failure);
  assert.deepEqual(pool.clients[0].releases, [true]);
});
