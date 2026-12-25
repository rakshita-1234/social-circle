import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { localDb, UserDoc } from '../db.js';
import { AuthenticatedRequest, JWT_SECRET } from '../middleware/authMiddleware.js';
import { sendResetPasswordEmail } from '../utils/emailService.js';

// Generates dynamic modern UI avatars
const getInitialAvatar = (name: string) => {
  return `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`;
};

const getInitialCover = (seed: string) => {
  return `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80`;
};

export const register = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username, name, email, password } = req.body;

    // Direct input validations
    if (!username || !name || !email || !password) {
      return res.status(400).json({ error: 'All fields (username, name, email, password) are required.' });
    }

    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: 'Username must be between 3 and 20 characters.' });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return res.status(400).json({ error: 'Username can only contain alphanumeric characters and underscores.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    // Check availability
    const existsUser = localDb.users.find(
      u => u.username.toLowerCase() === normalizedUsername || u.email.toLowerCase() === normalizedEmail
    );

    if (existsUser) {
      return res.status(400).json({ error: 'Username or email already taken.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    
    const newUser: UserDoc = {
      id: 'usr_' + Math.random().toString(36).substr(2, 9),
      username: normalizedUsername,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      bio: `Hello, I am ${name}! Nice to meet you.`,
      avatarUrl: getInitialAvatar(normalizedUsername),
      coverUrl: getInitialCover(normalizedUsername),
      followers: [],
      following: [],
      createdAt: new Date().toISOString()
    };

    localDb.users.push(newUser);
    localDb.save();

    // Sign JWT
    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: '7d' });

    // Exclude passwordHash from response
    const { passwordHash: _, ...userSafe } = newUser;

    return res.status(201).json({
      message: 'User registered successfully!',
      token,
      user: userSafe
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
};

export const login = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { emailOrUsername, password } = req.body;

    if (!emailOrUsername || !password) {
      return res.status(400).json({ error: 'Email/username and password are required.' });
    }

    const normalizedInput = emailOrUsername.trim().toLowerCase();

    const user = localDb.users.find(
      u => u.email.toLowerCase() === normalizedInput || u.username.toLowerCase() === normalizedInput
    );

    if (!user) {
      return res.status(400).json({ error: 'Invalid email/username or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email/username or password.' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    const { passwordHash: _, ...userSafe } = user;

    return res.status(200).json({
      message: 'Logged in successfully!',
      token,
      user: userSafe
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
};

export const editProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const currentUser = req.user;
    if (!currentUser) return res.status(401).json({ error: 'Unauthorized' });

    const { name, bio, avatarUrl, coverUrl, username, website, location } = req.body;

    // Find our database entry
    const user = localDb.users.find(u => u.id === currentUser.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (name !== undefined) user.name = name.trim();
    if (bio !== undefined) user.bio = bio.trim();
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
    if (coverUrl !== undefined) user.coverUrl = coverUrl;
    if (website !== undefined) user.website = website.trim();
    if (location !== undefined) user.location = location.trim();

    if (username !== undefined) {
      const targetUsername = username.trim().toLowerCase();
      if (targetUsername !== user.username) {
        if (targetUsername.length < 3 || targetUsername.length > 20 || !/^[a-zA-Z0-9_]+$/.test(targetUsername)) {
          return res.status(400).json({ error: 'Invalid username format.' });
        }
        // Check duplicate
        const duplicate = localDb.users.find(u => u.username === targetUsername && u.id !== user.id);
        if (duplicate) {
          return res.status(400).json({ error: 'Username is already taken.' });
        }
        user.username = targetUsername;
      }
    }

    localDb.save();

    const { passwordHash: _, ...userSafe } = user;
    return res.status(200).json({
      message: 'Profile updated successfully!',
      user: userSafe
    });
  } catch (err) {
    console.error('Profile edit error:', err);
    return res.status(500).json({ error: 'Internal server error during profile update.' });
  }
};

export const getCurrentUser = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { passwordHash: _, ...userSafe } = req.user;
  return res.status(200).json({ user: userSafe });
};

export const forgotPassword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email address is required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = localDb.users.find(u => u.email.toLowerCase() === normalizedEmail);

    if (!user) {
      // Return generic success to prevent account enumeration
      return res.status(200).json({
        message: 'If an account is registered with that email address, a password reset link has been sent.'
      });
    }

    // Generate JWT reset token
    const resetToken = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    // Hash token to prevent exposure in DB leaks
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Save token and expiry on user doc
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    localDb.save();

    // Build the secure reset URL
    const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const resetLink = `${origin}/reset-password/${resetToken}`;

    // Send reset email via custom email service
    await sendResetPasswordEmail({
      email: user.email,
      name: user.name,
      resetLink
    });

    // Never expose live password reset tokens in API responses (links are sent via SMTP or logged server-side in dev)
    return res.status(200).json({
      message: 'If an account is registered with that email address, a password reset link has been sent.'
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Internal server error processing password reset request.' });
  }
};

export const resetPassword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Reset token is required.' });
    }

    if (!password || !confirmPassword) {
      return res.status(400).json({ error: 'Password and confirm password fields are required.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    // Validate/Verify JWT structure & signature
    try {
      jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ error: 'The password reset token is invalid or has expired.' });
    }

    // Hash the token parameter to match against DB
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with this active token hash
    const user = localDb.users.find(u => u.resetPasswordTokenHash === tokenHash);

    if (!user) {
      return res.status(400).json({ error: 'This password reset link is invalid or has already been used.' });
    }

    // Check expiry
    if (!user.resetPasswordExpires) {
      return res.status(400).json({ error: 'This password reset link is invalid.' });
    }

    const expiryTime = new Date(user.resetPasswordExpires).getTime();
    if (Date.now() > expiryTime) {
      return res.status(400).json({ error: 'This password reset link has expired.' });
    }

    // Securely update password using bcrypt
    const passwordHash = await bcrypt.hash(password, 10);
    user.passwordHash = passwordHash;

    // Clear the active reset fields to prevent token reuse
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    localDb.save();

    return res.status(200).json({
      message: 'Your password has been reset successfully. Please log in with your new credentials.'
    });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Internal server error resetting password.' });
  }
};

export const verifyResetToken = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({ error: 'Reset token is required.', expired: false });
    }

    // Validate/Verify JWT structure & signature
    try {
      jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ error: 'The password reset token is invalid or has expired.', expired: true });
    }

    // Hash the token parameter to match against DB
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with this active token hash
    const user = localDb.users.find(u => u.resetPasswordTokenHash === tokenHash);

    if (!user) {
      return res.status(400).json({ error: 'This password reset link is invalid or has already been used.', expired: false });
    }

    // Check expiry
    if (!user.resetPasswordExpires) {
      return res.status(400).json({ error: 'This password reset link is invalid.', expired: false });
    }

    const expiryTime = new Date(user.resetPasswordExpires).getTime();
    if (Date.now() > expiryTime) {
      return res.status(400).json({ error: 'This password reset link has expired.', expired: true });
    }

    return res.status(200).json({ valid: true });
  } catch (err) {
    console.error('Verify reset token error:', err);
    return res.status(500).json({ error: 'Internal server error verifying token.' });
  }
};


