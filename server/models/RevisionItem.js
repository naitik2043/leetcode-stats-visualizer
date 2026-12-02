const mongoose = require("mongoose");

const revisionItemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  username: { type: String, required: true, trim: true, maxlength: 30 },
  usernameKey: { type: String, required: true, lowercase: true, trim: true },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  problemUrl: { type: String, trim: true, maxlength: 250, default: "" },
  difficulty: { type: String, required: true, enum: ["Easy", "Medium", "Hard"] },
  topic: { type: String, trim: true, maxlength: 60, default: "" },
  attemptsBeforeAccepted: { type: Number, min: 1, max: 100, default: null },
  timeSpentMinutes: { type: Number, min: 1, max: 600, default: null },
  timeSpentSeconds: { type: Number, min: 0, max: 36000, default: 0 },
  mistakeType: {
    type: String,
    enum: ["pattern-recognition", "edge-cases", "complexity", "implementation", "recall", "other"],
    default: "other"
  },
  notes: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["queued", "reviewing", "mastered"], default: "queued" },
  reviewedAt: { type: Date, default: null },
  reviewRepetitions: { type: Number, min: 0, max: 100, default: 0 },
  reviewIntervalDays: { type: Number, min: 0, max: 365, default: 0 },
  reviewEaseFactor: { type: Number, min: 1.3, max: 4, default: 2.5 },
  lastReviewQuality: { type: Number, min: 0, max: 5, default: null },
  lastReviewedAt: { type: Date, default: null },
  nextReviewAt: { type: Date, default: Date.now }
}, { timestamps: true, versionKey: false });

revisionItemSchema.index({ userId: 1, usernameKey: 1, status: 1, updatedAt: -1 });
revisionItemSchema.index({ userId: 1, usernameKey: 1, status: 1, nextReviewAt: 1 });
revisionItemSchema.index({ userId: 1, usernameKey: 1, nextReviewAt: 1, updatedAt: -1 });

module.exports = mongoose.models.RevisionItem ||
  mongoose.model("RevisionItem", revisionItemSchema);
