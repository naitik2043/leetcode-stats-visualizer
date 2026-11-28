async function upsertDailySnapshot(model, filter, update) {
  try {
    return await model.findOneAndUpdate(filter, update, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true
    }).lean();
  } catch (error) {
    if (error?.code !== 11000) throw error;

    // A concurrent request may have inserted today's unique snapshot first.
    return model.findOneAndUpdate(filter, { $set: update.$set }, {
      new: true,
      runValidators: true
    }).lean();
  }
}

module.exports = { upsertDailySnapshot };
