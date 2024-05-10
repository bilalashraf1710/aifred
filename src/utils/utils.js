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

/**
 * @param {number} time
 * @returns {Date}
 */
function getDateFromSeconds(time) {
  return new Date(time * 1000)
}

module.exports = { delay, getTableName, removePrefix, getDateFromSeconds }
