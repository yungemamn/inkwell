// server/src/services/auth.service.js
//
// Implements processing narratives exactly, in order.

import { logger } from "../lib/logger.js";
import bcrypt from "bcrypt";
import { UserRepository } from "../repositories/user.repository.js";
import { assertNonEmpty, ValidationError } from "../utils/validation.js";
import { TokenService } from "./token.service.js";
import { toPublicUser } from "../dto/user.dto.js";

class EmailAlreadyRegisteredError extends Error {}
class WeakPasswordError extends Error {}
class InvalidCredentialsError extends Error {}

// Section 4.5's "Magic Numbers" anti-pattern, corrected: the bcrypt
// cost factor is now a named constant instead of a bare 10. The minimum
// password length already was one (since Lecture 6).
const BCRYPT_COST_FACTOR = 10; // see Lecture 15 for the security tradeoff this number encodes
const MIN_PASSWORD_LENGTH = 8;

export const AuthService = {
  async register({ email, displayName, password }) {
    assertNonEmpty(email, "email", "MISSING_EMAIL");
    assertNonEmpty(displayName, "displayName", "MISSING_DISPLAY_NAME");
    assertNonEmpty(password, "password", "MISSING_PASSWORD");

    const existing = await UserRepository.findByEmail(email);
    if (existing) {
      throw new EmailAlreadyRegisteredError();
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new WeakPasswordError();
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST_FACTOR);

    let user;
    try {
      user = await UserRepository.create({ email, displayName, passwordHash });
    } catch (err) {
      // Defense in depth (Lecture 4): the DB's @unique
      // constraint may reject a race-condition duplicate that slipped
      // past the check above.
      throw new EmailAlreadyRegisteredError();
    }

    const tokens = TokenService.issueTokens(user);
    // Lecture 22: return only the public fields from the shared DTO
    // (Lecture 16), never the database row. The old toUserPublic() here
    // already dropped passwordHash, but still sent email and createdAt,
    // and the client kept them in localStorage.
    return { user: toPublicUser(user), ...tokens };
  },

  async login({ email, password }) {
    // A missing email used to reach Prisma as undefined and come back as a
    // 500. Same 401 as a wrong password, so it doesn't say which one was off.
    if (typeof email !== "string" || typeof password !== "string") {
      // A09's fix: a failed login is now a recorded, searchable event
      // instead of a silent failure only the person typing it sees.
      logger.warn({ event: "auth.login.failed", email }, "Failed login attempt");
      throw new InvalidCredentialsError();
    }

    const user = await UserRepository.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      // Lecture 22: an unknown email or a wrong password is logged the same
      // way. Before this, only the non-string case above was logged.
      logger.warn({ event: "auth.login.failed", email }, "Failed login attempt");
      throw new InvalidCredentialsError();
    }

    const tokens = TokenService.issueTokens(user);
    return { user: toPublicUser(user), ...tokens };
  },
};

export { EmailAlreadyRegisteredError, WeakPasswordError, InvalidCredentialsError, ValidationError };
