const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  emial: { type: String, required: true, unique: true },
  password: { type: String, require: true },
  country: { type: String },
  resetPasswordToken: { type: String },
  resetPasswordExpiry: { type: Date },
});
module.exports = mongoose.model("User", userSchema);
