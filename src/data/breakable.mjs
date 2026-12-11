// Long dotted, hyphenated or `a|b|c` identifiers (a permission node, a config key, a choice of words) wrap in a table cell at their separators instead
// of pushing the column wider than the page: the text stays one piece for a reader (copy, search), only the line may break.
// A word shorter than MIN_LENGTH stays whole, and so does the space between words (a command's words wrap at the spaces).
const SEPARATED = /(?<=[A-Za-z0-9][._-])(?=[A-Za-z0-9])|(?<=\|)(?=[^\s|\]>])/;
const MIN_LENGTH = 14;

/** The pieces a cell may break between; joining them gives back the text. */
export function breakParts(text) {
  const parts = [];
  for (const token of text.split(/(\s+)/)) {
    if (!token) continue;
    if (/^\s/.test(token)) parts[parts.length - 1] += token;
    else if (token.length >= MIN_LENGTH) parts.push(...token.split(SEPARATED));
    else parts.push(token);
  }
  return parts;
}
