function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    const errors = [];

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        errors.push(...result.error.issues.map((i) => ({ location: 'params', ...i })));
      } else {
        req.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        errors.push(...result.error.issues.map((i) => ({ location: 'query', ...i })));
      } else {
        req.validatedQuery = result.data;
        try {
          req.query = result.data;
        } catch {
          // Express 5 defines req.query as a getter-only property
        }
      }
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        errors.push(...result.error.issues.map((i) => ({ location: 'body', ...i })));
      } else {
        req.body = result.data;
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: errors,
        },
      });
    }

    return next();
  };
}

module.exports = { validate };
