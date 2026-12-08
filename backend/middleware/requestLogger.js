module.exports = (req, res, next) => {
  const start = performance.now();
  res.once('finish', () => {
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${(performance.now() - start).toFixed(2)} ms]`);
  });
  next();
};
