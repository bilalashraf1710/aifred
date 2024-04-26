const delay = (time) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(0)
    }, time)
  })
}

/**
 *
 * @param {string} name
 * @param {string}
 */
function getTableName(name) {
  const environment = process.env.ENV_NAME
  return `${name}-${environment}`
}

/**
 *
 * @param {string} str the original string
 * @param {string} prefix the prefix to remove
 * @returns {string}
 */
function removePrefix(str, prefix) {
  if (str.startsWith(prefix)) {
    return str.substring(prefix.length)
  }

  return str
}

module.exports = { delay, getTableName, removePrefix }
