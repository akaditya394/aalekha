class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// Express 4 does not catch rejected promises on its own.
const route = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

// Query and body values can arrive as objects (?a[$ne]=1); only accept strings.
const text = (value, max = 500) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = { HttpError, route, text, escapeRegex };
