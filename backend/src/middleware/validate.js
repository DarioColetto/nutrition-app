/**
 * Middleware factory: validates a Zod schema against `req[source]`
 * and stores the parsed data on `req.validated[source]`.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const data = schema.parse(req[source]);
    req.validated = req.validated || {};
    req.validated[source] = data;
    next();
  };
}
