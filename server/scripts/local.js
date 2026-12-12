// Runs the server against a throwaway in-memory MongoDB: no database needed.
// Everything is lost when it stops.
const { MongoMemoryServer } = require("mongodb-memory-server");

MongoMemoryServer.create({ instance: { port: 27099 } }).then((mongo) => {
  process.env.DATABASE = mongo.getUri("aalekha");
  console.log(`Using temporary database ${process.env.DATABASE}`);
  require("../index");
});
