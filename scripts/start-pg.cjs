/* Start embedded PostgreSQL for local dev/testing. */
const EmbeddedPostgres = require("embedded-postgres").default ?? require("embedded-postgres");

const pg = new EmbeddedPostgres({
  databaseDir: "/workspace/ardor/.pgdata",
  user: "ardor",
  password: "ardor",
  port: 5432,
  persistent: true,
});

(async () => {
  try {
    await pg.initialise();
    console.log("pg: initialised");
  } catch (e) {
    console.log("pg: initialise skipped (may already exist):", e.message);
  }
  await pg.start();
  console.log("pg: started on 5432");
  try {
    await pg.createDatabase("ardor");
    console.log("pg: database 'ardor' created");
  } catch (e) {
    console.log("pg: database exists or skipped:", e.message);
  }
  // Keep process alive to serve connections.
  setInterval(() => {}, 1 << 30);
})().catch((e) => {
  console.error("pg: fatal", e);
  process.exit(1);
});
