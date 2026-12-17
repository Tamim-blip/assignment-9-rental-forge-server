import { env } from "../config/env.js";
import { sendError } from "../utils/apiResponse.js";

/**
 * Checks the Better Auth session using the cookie sent by the browser.
 * The Next.js app owns Better Auth, so the session is verified by asking its
 * get-session endpoint. The verified user is attached to req.user.
 */
export async function verifySession(req, res, next) {
  const cookie = req.headers.cookie;

  if (!cookie) {
    return sendError(res, 401, "Please sign in to continue.");
  }

  const response = await fetch(`${env.authUrl}/api/auth/get-session`, {
    headers: { cookie },
  });

  if (!response.ok) {
    return sendError(res, 401, "Please sign in to continue.");
  }

  const authSession = await response.json();

  if (!authSession?.user?.id) {
    return sendError(res, 401, "Please sign in to continue.");
  }

  // Only use the user id from the verified session, never from the browser.
  req.user = authSession.user;
  next();
}
