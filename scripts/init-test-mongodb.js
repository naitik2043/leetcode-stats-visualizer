const mongoose = require("mongoose");

async function main() {
  const connectionString = process.env.MONGODB_URI;
  if (!connectionString) throw new Error("MONGODB_URI is required to initialize the test replica set.");

  const directUrl = new URL(connectionString);
  directUrl.pathname = "/admin";
  directUrl.searchParams.delete("replicaSet");
  directUrl.searchParams.set("directConnection", "true");

  await mongoose.connect(directUrl.toString(), { serverSelectionTimeoutMS: 5000 });
  try {
    const admin = mongoose.connection.db.admin();
    let hello = await admin.command({ hello: 1 });
    if (!hello.setName) {
      await admin.command({
        replSetInitiate: {
          _id: "rs0",
          members: [{ _id: 0, host: "127.0.0.1:27017" }]
        }
      });
    }

    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      hello = await admin.command({ hello: 1 });
      if (hello.isWritablePrimary) {
        process.stdout.write("MongoDB replica set rs0 is ready.\n");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error("MongoDB replica set did not elect a primary within 30 seconds.");
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  process.stderr.write("MongoDB test replica initialization failed: " + error.message + "\n");
  process.exitCode = 1;
});
