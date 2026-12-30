export const sendSuccess = (res, { statusCode = 200, message = 'Success', data = {}, meta = null } = {}) => {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
};

export const sendError = (res, { statusCode = 500, message = 'Something went wrong', details = null, code = null } = {}) => {
  const payload = {
    success: false,
    message,
  };
  if (code) payload.code = code;
  if (details) payload.details = details;
  return res.status(statusCode).json(payload);
};
