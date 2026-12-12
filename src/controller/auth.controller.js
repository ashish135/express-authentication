import userModel from "../models/user.model.js";
import { otpModal } from "../models/otp.model.js";
import sessionModel from "../models/session.model.js";
import crypto from "crypto"
import jwt from "jsonwebtoken";
import env from "./../config/env.js";
import { generateOTP } from "../utils/utils.js";
import otpTemplate from "../templates/otpTemplate.js";
import { sendEmail } from "../services/email.service.js";

export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await userModel.findOne({ email });

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password not found" })
  }

  const passwordHash = crypto.createHash("sha256").update(password).digest("hex");
  const isPasswordMatched = passwordHash === user.password;

  if (!isPasswordMatched) {
    return res.status(401).json({ message: "Invalid password!" })
  }

  if (!user.verified) {
    return res.status(401).json({ message: "Email not verified!" })
  }

  const refreshToken = jwt.sign({
    id: user._id,
  }, env.JWT_SECRET, {
    expiresIn: "7d"
  })

  const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
  const session = await sessionModel.create({
    user: user._id,
    refreshTokenHash,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });
  const accessToken = jwt.sign({
    id: user._id,
    sessionId: session._id
  }, env.JWT_SECRET, {
    expiresIn: "15min"
  });

  res.cookie("refreshToken", refreshToken, {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: true,
    sameSite: "strict"
  })

  res.status(200).json({
    message: "Logged in successfully!",
    user: {
      username: user.username,
      email: user.email
    },
    accessToken
  })
};

export const register = async (req, res) => {
  const { username, email, password } = req.body;

  const isAlreadyExsist = await userModel.findOne({
    $or: [
      { username },
      { email }
    ]
  })

  if (isAlreadyExsist) {
    return res.status(409).json({
      message: "Username or email already exists!!"
    })
  }

  const passwordHash = crypto.createHash("sha256").update(password).digest("hex");

  const user = await userModel.create({
    username,
    email,
    password: passwordHash
  })

  const otp = generateOTP();
  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

  const otpHTML = otpTemplate(otp);
  await otpModal.create({
    email: user.email,
    user: user._id,
    otpHash
  })

  await sendEmail(email, "Email Verification", `Your OTP is ${otp}. It is valid for 5 minutes.`, otpHTML)
  // const refreshToken = jwt.sign({
  //   id: (await user)._id
  // }, env.JWT_SECRET, { expiresIn: '7d' });

  // const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

  // const session = await sessionModel.create({
  //   user: user._id,
  //   refreshTokenHash,
  //   ip: req.ip,
  //   userAgent: req.headers['user-agent']
  // })

  // const accessToken = jwt.sign({
  //   id: (await user)._id,
  //   sessionId: session._id,
  // }, env.JWT_SECRET, { expiresIn: '15m' });

  // res.cookie("refreshToken", refreshToken, {
  //   maxAge: 7 * 24 * 60 * 60 * 1000,
  //   httpOnly: true,
  //   secure: true,
  //   sameSite: "strict"
  // })

  res.status(201).json({
    message: "User created!",
    user: {
      username: user.username,
      email: user.email,
      verified: user.verified
    }
  })
};

export const verifyEmail = async (req, res) => {
  // Accept the payload from the JSON body (POST) or the query string (GET),
  // because browsers cannot send a body with a GET request.
  const { email, otp } = { ...req.query, ...(req.body || {}) };

  if (!email || !otp) {
    return res.status(400).json({ message: "Email and OTP are required!" })
  }

  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
  const otpFound = await otpModal.findOne({
    email,
    otpHash
  });

  if (!otpFound) {
    return res.status(401).json({
      message: "OTP not found!!"
    })
  }

  const user = await userModel.findByIdAndUpdate(otpFound.user, {
    verified: true
  }, {
    new: true
  });

  await otpModal.deleteMany({ user: otpFound.user });

  res.status(200).json({
    message: "Email verified successfully!",
    user: {
      username: user.username,
      email: user.email,
      verified: user.verified
    }
  });
};

export const me = async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "token not found!!"
    })
  }

  let verify;
  try {
    verify = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({
      message: "Invalid or expired token!"
    })
  }

  const user = await userModel.findById(verify.id)
  if (!user) {
    return res.status(404).json({
      message: "User not found!"
    })
  }
  res.status(200).json({
    message: "user fetched successfully!",
    user: {
      username: user.username,
      email: user.email
    }
  })
};

export const refreshToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({
      message: "Refresh token not found!"
    })
  }

  const decoded = jwt.verify(refreshToken, env.JWT_SECRET);

  const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

  const session = await sessionModel.findOne({
    refreshTokenHash,
    revoked: false
  });

  if (!session) {
    return res.status(400).json({
      message: "Invalid refresh token!"
    })
  }

  const accessToken = jwt.sign({
    id: decoded.id,
    sessionId: session._id
  }, env.JWT_SECRET, { expiresIn: '15m' });

  const newRefreshToken = jwt.sign({
    id: decoded.id
  }, env.JWT_SECRET, { expiresIn: '7d' });

  const newRefreshTokenHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");

  session.refreshTokenHash = newRefreshTokenHash;
  session.save();

  res.cookie("refreshToken", newRefreshToken, {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: true,
    sameSite: "strict"
  })

  res.status(200).json({
    message: "Access toekn refreshed successfully!",
    accessToken
  })
};

export const logout = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(400).json({
      message: "Refresh token not found!"
    })
  }

  const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

  const session = await sessionModel.findOne({
    refreshTokenHash,
    revoked: false
  })
  if (!session) {
    return res.status(400).json({
      message: "Invalid refresh token!"
    })
  }

  session.revoked = true;
  session.save();
  res.clearCookie("refreshToken");
  res.status(200).json({ message: "Logged out successfully!" })
};

export const logoutAll = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(400).json({
      message: "Refresh token not found!"
    })
  }

  const decode = jwt.verify(refreshToken, env.JWT_SECRET);
  await sessionModel.updateMany({
    user: decode.id,
    revoked: false
  }, {
    revoked: true
  })
  res.clearCookie("refreshToken");
  res.status(200).json({ message: "Logged out from all devices successfully!" })
};