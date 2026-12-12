import mongoose from "mongoose";

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, "Email is required!"]
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    refs: "users",
    required: [true, "User is required!"]
  },
  otpHash: {
    type: String,
    required: [true, "OTP hash is required!"]
  }
}, {
  timestamps: true
});

export const otpModal = mongoose.model("otps", otpSchema)