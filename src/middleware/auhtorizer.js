function hasValidAccessKey(req) {
  return req.header("authorization") === "ALLOW"
}

module.exports = { hasValidAccessKey }