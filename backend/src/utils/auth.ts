import jwt from "jsonwebtoken";

// Refactor helpers (Step 1 refactor): reused by register now, login next step.
export const signToken = (id: string, role: string) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET as string, {
    expiresIn: (process.env.JWT_EXPIRES_IN || "24h") as jwt.SignOptions["expiresIn"],
  });

export const toPublicUser = (u: { _id: unknown; name: string; email: string; role: string }) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
});
