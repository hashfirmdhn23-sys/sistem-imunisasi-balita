const jwt = require('jsonwebtoken');
const { HttpError } = require('../utils/http');

function authenticate(allowedRole) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Silakan login terlebih dahulu.'));

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (allowedRole && payload.role !== allowedRole) {
        return next(new HttpError(403, 'Anda tidak memiliki hak akses untuk fitur ini.'));
      }
      req.auth = payload;
      return next();
    } catch {
      return next(new HttpError(401, 'Sesi login tidak valid atau sudah kedaluwarsa.'));
    }
  };
}

module.exports = { authenticate };
