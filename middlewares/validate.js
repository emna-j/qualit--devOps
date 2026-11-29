export const validate =
  (schema, type = "body") =>
  (req, res, next) => {
    try {
      req[type] = schema.parse(req[type]);
      next();
    } catch (error) {
      next(error);
    }
  };
