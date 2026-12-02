const mongoose = require("mongoose");

const companyPackSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  company: { type: String, required: true, trim: true, maxlength: 60 },
  role: { type: String, trim: true, maxlength: 60, default: "Software Engineer" },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  items: [{
    title: { type: String, required: true, trim: true, maxlength: 120 },
    problemUrl: { type: String, trim: true, maxlength: 250, default: "" },
    difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], default: "Medium" },
    topic: { type: String, trim: true, maxlength: 60, default: "" },
    status: { type: String, enum: ["todo", "solving", "solved", "revisit"], default: "todo" },
    notes: { type: String, trim: true, maxlength: 500, default: "" }
  }],
  version: { type: Number, default: 1, min: 1 }
}, { timestamps: true, versionKey: false });

companyPackSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.models.CompanyPack || mongoose.model("CompanyPack", companyPackSchema);
