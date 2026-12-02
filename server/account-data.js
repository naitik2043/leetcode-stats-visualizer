const mongoose = require("mongoose");

const User = require("./models/User");
const ProfileSnapshot = require("./models/ProfileSnapshot");
const Goal = require("./models/Goal");
const RevisionItem = require("./models/RevisionItem");
const CodePaste = require("./models/CodePaste");
const IntegrationTicket = require("./models/IntegrationTicket");
const Roadmap = require("./models/Roadmap");
const CompanyPack = require("./models/CompanyPack");
const DeveloperProfile = require("./models/DeveloperProfile");

const OWNED_COLLECTIONS = [
  { key: "snapshots", model: ProfileSnapshot },
  { key: "goals", model: Goal },
  { key: "revisions", model: RevisionItem },
  { key: "codeVaultItems", model: CodePaste },
  { key: "integrationTickets", model: IntegrationTicket },
  { key: "roadmaps", model: Roadmap },
  { key: "companyPacks", model: CompanyPack },
  { key: "developerProfiles", model: DeveloperProfile }
];

async function deleteOwnedAccountData(userId) {
  if (!userId || !mongoose.isValidObjectId(userId)) {
    throw new TypeError("A valid account identifier is required.");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      for (const { model } of OWNED_COLLECTIONS) {
        await model.deleteMany({ userId }, { session });
      }
      await User.deleteOne({ _id: userId }, { session });
    });
  } finally {
    await session.endSession();
  }

  const counts = await Promise.all([
    ...OWNED_COLLECTIONS.map(({ model }) => model.countDocuments({ userId })),
    User.countDocuments({ _id: userId })
  ]);
  const verification = Object.fromEntries(
    OWNED_COLLECTIONS.map(({ key }, index) => [key, counts[index]])
  );
  verification.account = counts[counts.length - 1];
  verification.verified = counts.every((count) => count === 0);
  return verification;
}

module.exports = { deleteOwnedAccountData, OWNED_COLLECTIONS };
