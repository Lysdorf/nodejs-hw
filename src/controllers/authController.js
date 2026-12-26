import bcrypt from 'bcrypt';
import createHttpError from 'http-errors';
import { User } from '../models/user.js';

import { Session } from '../models/session.js';
import { createSession, setSessionCookie } from '../services/auth.js';

export const registerUser = async (req, res) => {
  const { username, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) throw createHttpError(400, 'Email in use');

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUser = await User.create({
    username,
    email,
    password: hashedPassword,
  });

  const newSession = await createSession(newUser._id);
  setSessionCookie(res, newSession);

  res.status(201).json(newUser);
};

export const loginUser = async (req, res) => {
  const { login, password } = req.body;
  const user = await User.findOne({
    $or: [{ email: login, username: login }],
  });

  if (!user) throw createHttpError(401, 'Invalid credentials');

  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) throw createHttpError(401, 'Invalid credentials');

  await Session.deleteOne({ userId: user._id });

  const newSession = await createSession(user._id);
  setSessionCookie(res, newSession);

  res.status(200).json(user);
};

export const logoutUser = async (req, res) => {
  const { sessionId } = req.cookies;

  if (sessionId) {
    await Session.deleteOne({ _id: sessionId });
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.clearCookie('sessionId');

  res.status(204).send();
};

export const refreshUserSession = async (req, res) => {
  const { sessionId, refreshToken } = req.cookies;

  const session = await Session.findOne({
    _id: sessionId,
    refreshToken,
  });

  if (!session) throw createHttpError(401, 'Session not found');

  const isSessionTokenExpired = session.refreshTokenValidUntil < new Date();

  if (isSessionTokenExpired) {
    await Session.deleteOne();
    res.cookie('accessToken');
    res.cookie('refreshToken');
    res.cookie('sessionId');
    throw createHttpError(401, 'Session token expired');
  }

  await Session.deleteOne();

  const newSession = await createSession(session.userId);
  setSessionCookie(res, newSession);

  res.status(200).json({ message: 'Session refreshed' });
};
