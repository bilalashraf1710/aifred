const delay = (time) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(0)
    }, time)
  })
}

module.exports = { delay }
