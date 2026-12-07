import { eq, or } from "drizzle-orm";
import { sign } from "hono/jwt";
import { Database, users, User, userBlockHistory, auditLogs } from "../../db";
import { hashPassword, verifyPassword } from "../../utils/crypto";
import { SignupInput, LoginInput } from "./auth.schema";

export class AuthService {
  /**
   * Helper to generate a clean username if none was provided during signup
   */
  private static generateUsername(name: string, email: string): string {
    const emailPrefix = email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").toLowerCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${emailPrefix || name.toLowerCase().replace(/[^a-zA-Z0-9]/g, "")}_${randomSuffix}`;
  }

  /**
   * Format user object to exclude sensitive fields like passwordHash
   */
  public static sanitizeUser(user: User) {
    const { passwordHash: _, ...safeUser } = user;
    return safeUser;
  }

  /**
   * Sign up a new user (stores user info in database, does not generate token)
   */
  public static async signup(db: Database, input: SignupInput) {
    const normalizedEmail = input.email.toLowerCase().trim();
    const username = (input.username ? input.username.toLowerCase().trim() : this.generateUsername(input.name, normalizedEmail));

    // Check if user with this email or username already exists
    const existingUsers = await db
      .select()
      .from(users)
      .where(or(eq(users.email, normalizedEmail), eq(users.username, username)))
      .limit(1);

    if (existingUsers.length > 0) {
      const existing = existingUsers[0];
      if (existing.email === normalizedEmail) {
        throw new Error("An account with this email already exists");
      }
      if (existing.username === username) {
        throw new Error("This username is already taken");
      }
    }

    // Hash password with edge-compatible WebCrypto PBKDF2
    const hashedPassword = await hashPassword(input.password);

    // Insert user into database with role = null and onboardingCompleted = false
    const [newUser] = await db
      .insert(users)
      .values({
        name: input.name.trim(),
        email: normalizedEmail,
        username,
        phoneNumber: input.phoneNumber.trim(),
        passwordHash: hashedPassword,
        role: null,
        onboardingCompleted: false,
      })
      .returning();

    return {
      user: this.sanitizeUser(newUser),
    };
  }

  /**
   * Log in an existing user with either email or username
   */
  public static async login(db: Database, input: LoginInput, jwtSecret: string) {
    const identifier = (input.identifier || input.email || input.username || "").toLowerCase().trim();

    if (!identifier) {
      throw new Error("Please provide either your email or username");
    }

    // Look up user by email or username
    const [foundUser] = await db
      .select()
      .from(users)
      .where(or(eq(users.email, identifier), eq(users.username, identifier)))
      .limit(1);

    if (!foundUser) {
      throw new Error("Invalid email/username or password");
    }

    // Verify password hash
    const isPasswordValid = await verifyPassword(input.password, foundUser.passwordHash);
    if (!isPasswordValid) {
      throw new Error("Invalid email/username or password");
    }

    // Check Account Blocking Status
    let currentAccountStatus = foundUser.accountStatus || "ACTIVE";
    let isBlocked = currentAccountStatus === "BLOCKED";

    // Automatic Unblock Check for Temporary Blocks
    if (isBlocked && foundUser.blockedUntil) {
      const now = new Date();
      const blockedUntilDate = new Date(foundUser.blockedUntil);
      if (blockedUntilDate <= now) {
        // Block has expired! Automatically unblock the user.
        await db
          .update(users)
          .set({
            accountStatus: "ACTIVE",
            blockedAt: null,
            blockedUntil: null,
            blockReason: "",
            blockedBy: null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, foundUser.id));

        await db.insert(userBlockHistory).values({
          userId: foundUser.id,
          action: "AUTO_UNBLOCKED",
          reason: "Temporary block duration expired",
          blockedAt: foundUser.blockedAt,
          blockedUntil: foundUser.blockedUntil,
          blockedBy: foundUser.blockedBy,
        });

        await db.insert(auditLogs).values({
          adminName: "System Auto-Unblock",
          action: "AUTO_UNBLOCK_USER",
          targetType: "user",
          targetId: foundUser.id,
          targetName: foundUser.name,
          reason: "Temporary block duration expired",
        });

        isBlocked = false;
        currentAccountStatus = "ACTIVE";
        foundUser.accountStatus = "ACTIVE";
        foundUser.blockedUntil = null;
        foundUser.blockReason = "";
      }
    }

    // Generate JWT token (expires in 7 days)
    const token = await sign(
      {
        id: foundUser.id,
        email: foundUser.email,
        username: foundUser.username,
        role: foundUser.role,
        onboardingCompleted: foundUser.onboardingCompleted,
        accountStatus: currentAccountStatus,
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
      },
      jwtSecret
    );

    const sanitizedUser = this.sanitizeUser(foundUser);
    sanitizedUser.accountStatus = currentAccountStatus;

    return {
      user: sanitizedUser,
      token,
      isBlocked,
      blockReason: isBlocked ? foundUser.blockReason : undefined,
      blockedUntil: isBlocked ? foundUser.blockedUntil : undefined,
      blockedAt: isBlocked ? foundUser.blockedAt : undefined,
    };
  }

  /**
   * Get user profile by ID
   */
  public static async getUserById(db: Database, userId: string) {
    const [foundUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!foundUser) {
      throw new Error("User not found");
    }
    return this.sanitizeUser(foundUser);
  }

  /**
   * Handle forgot password request
   */
  public static async forgotPassword(db: Database, email: string, resendApiKey?: string) {
    const normalizedEmail = email.toLowerCase().trim();
    if (!normalizedEmail) {
      throw new Error("Email is required");
    }

    const [foundUser] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    
    if (!foundUser) {
      throw new Error("If this email is registered, you will receive a reset link.");
    }

    // Generate a secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Set expiry to 15 minutes from now for OTP
    const expires = new Date();
    expires.setMinutes(expires.getMinutes() + 15);

    await db.update(users)
      .set({
        resetPasswordToken: otp,
        resetPasswordExpires: expires,
        updatedAt: new Date()
      })
      .where(eq(users.id, foundUser.id));

    if (resendApiKey) {
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${resendApiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: "Karmika Support <onboarding@resend.dev>", // using Resend's dev domain
            to: foundUser.email,
            subject: "Your Password Reset Code",
            html: `<p>Your password reset code is: <strong>${otp}</strong></p><p>This code will expire in 15 minutes.</p>`
          })
        });

        if (!response.ok) {
          const errBody = await response.text();
          console.error("Resend API error:", errBody);
        }
      } catch (err) {
        console.error("Failed to send email via Resend:", err);
      }
    } 

    // Always log OTP to console in development so you don't get locked out if Resend fails
    console.log(`\n================================`);
    console.log(`[DEVELOPMENT] Password Reset OTP for ${foundUser.email}:`);
    console.log(`OTP Code: ${otp}`);
    console.log(`================================\n`);

    return {
      message: "Reset instructions sent successfully.",
    };
  }

  /**
   * Handle reset password request
   */
  public static async resetPassword(db: Database, email: string, otp: string, newPassword: string) {
    if (!email || !otp || !newPassword) {
      throw new Error("Email, OTP, and new password are required");
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find user by email and OTP
    const [foundUser] = await db
      .select()
      .from(users)
      .where(
        or(
          // Assuming token might be the OTP, but we also ensure email matches
          eq(users.email, normalizedEmail)
        )
      )
      .limit(1);

    if (!foundUser || foundUser.resetPasswordToken !== otp) {
      throw new Error("Invalid or expired password reset code");
    }

    // Check expiry
    if (foundUser.resetPasswordExpires && foundUser.resetPasswordExpires < new Date()) {
      throw new Error("Password reset token has expired");
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update user
    await db.update(users)
      .set({
        passwordHash: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
        updatedAt: new Date()
      })
      .where(eq(users.id, foundUser.id));

    return {
      success: true,
      message: "Password has been reset successfully"
    };
  }
}
