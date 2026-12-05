import { AppError } from "../utils/AppError.js";

/**
 * Validates req.body, req.query, and/or req.params using Zod schemas.
 * Stores validated values on req.validated (safe for Express 5 where req.query is read-only).
 */
export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    req.validated = {};

    const checks = [
      { key: "params", schema: params, data: req.params },
      { key: "query", schema: query, data: req.query },
      { key: "body", schema: body, data: req.body },
    ];

    for (const { key, schema, data } of checks) {
      if (!schema) continue;

      const result = schema.safeParse(data);
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join(".") || key,
          message: issue.message,
        }));
        return next(new AppError("Validation failed", 400, details));
      }

      req.validated[key] = result.data;
      if (key === "body") {
        req.body = result.data;
      }
    }

    next();
  };
}
