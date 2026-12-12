const { createRemoteJWKSet, jwtVerify, decodeJwt } = require("jose");
const config = require("../config");
const { HttpError, route } = require("./http");

const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

const expired = () => new HttpError(401, "Your session has expired. Please sign in again.");

// Verifies a Firebase ID token with Google's public keys; no service account needed.
const verifyToken = async (token, keys = googleKeys) => {
  const claims = {
    issuer: `https://securetoken.google.com/${config.firebaseProjectId}`,
    audience: config.firebaseProjectId,
  };
  if (config.authEmulator) {
    // The Firebase emulator issues unsigned tokens. Never reachable in production.
    const payload = decodeJwt(token);
    if (payload.iss !== claims.issuer || payload.exp * 1000 < Date.now()) throw expired();
    return payload;
  }
  const { payload } = await jwtVerify(token, keys, { ...claims, algorithms: ["RS256"] });
  return payload;
};

const requireUser = route(async (req, res, next) => {
  const [scheme, token] = (req.get("authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token) throw new HttpError(401, "Please sign in to continue.");
  let claims;
  try {
    claims = await verifyToken(token);
  } catch (error) {
    if (/^ERR_JW[ST]_|^ERR_JWKS_NO|^ERR_JOSE_(ALG|NOT)/.test(error.code) || error instanceof HttpError) throw expired();
    console.error("Could not verify a sign-in:", error.message);
    throw new HttpError(503, "We couldn't check your sign-in. Please try again.");
  }
  // Entries are owned by email, so an unconfirmed address proves nothing.
  if (!claims.email || !claims.email_verified) {
    throw new HttpError(403, "Please use an account with a confirmed email address.");
  }
  const isEditor = config.editorEmails.includes(claims.email.toLowerCase());
  req.user = {
    email: claims.email,
    name: claims.name || "",
    picture: claims.picture || "",
    isEditor,
    canPublish: isEditor || !config.editorsOnly,
  };
  next();
});

const requireEditor = (req, res, next) =>
  next(req.user.isEditor ? undefined : new HttpError(403, "Only editors can do that."));

module.exports = { requireUser, requireEditor, verifyToken };
