const jwt = require("jsonwebtoken");

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");
  return process.env.JWT_SECRET;
};

const signToken = (id, role) => jwt.sign({ sub: id, role }, secret(), { expiresIn: "30d" });

function readToken(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return { error: "Missing token" };
  try {
    return { payload: jwt.verify(token, secret()) };
  } catch {
    return { error: "Invalid or expired token" };
  }
}

// Trainer-only routes. Tokens issued before roles existed have no role and are treated as trainer.
function requireAuth(req, res, next) {
  const { payload, error } = readToken(req);
  if (error) return res.status(401).json({ error });
  if (payload.role && payload.role !== "trainer") return res.status(403).json({ error: "Trainers only" });
  req.trainerId = payload.sub;
  next();
}

// Client (gym member) routes.
function requireClient(req, res, next) {
  const { payload, error } = readToken(req);
  if (error) return res.status(401).json({ error });
  if (payload.role !== "client") return res.status(403).json({ error: "Clients only" });
  req.clientId = payload.sub;
  next();
}

module.exports = { signToken, requireAuth, requireClient };
