const mongoose = require("mongoose");

const developerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  githubUsername: { type: String, trim: true, lowercase: true, maxlength: 39, default: "" },
  verificationTokenHash: { type: String, select: false, default: "" },
  verificationExpiresAt: { type: Date, select: false, default: null },
  githubVerifiedAt: { type: Date, default: null },
  isPublic: { type: Boolean, default: false },
  displayName: { type: String, trim: true, maxlength: 80, default: "" },
  bio: { type: String, trim: true, maxlength: 240, default: "" },
  leetcodeUsername: { type: String, trim: true, maxlength: 30, default: "" },
  totalSolved: { type: Number, min: 0, default: 0 },
  contestRating: { type: Number, min: 0, default: null },
  sourceUpdatedAt: { type: Date, default: null }
}, { timestamps: true, versionKey: false });

developerProfileSchema.index({ isPublic: 1, githubVerifiedAt: 1, totalSolved: -1, contestRating: -1 });
developerProfileSchema.index({ githubUsername: 1 }, {
  unique: true,
  partialFilterExpression: { githubVerifiedAt: { $type: "date" } },
  name: "one_verified_github_identity"
});

module.exports = mongoose.models.DeveloperProfile || mongoose.model("DeveloperProfile", developerProfileSchema);
