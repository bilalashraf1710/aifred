function removePrefix(str, prefix) {
  // Check if the string starts with the specified prefix
  if (str.startsWith(prefix)) {
    // Extract the substring after the prefix
    const substring = str.substring(prefix.length)
    // Convert the substring to uppercase
    return substring
  } else {
    // If the string doesn't start with the prefix, return the original string
    return str
  }
}

module.exports = { removePrefix }
