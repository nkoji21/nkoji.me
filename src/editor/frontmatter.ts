const PLAIN_SCALAR = /^[^\s\-?:,[\]{}#&*!|>'"%@`][^#:]*$/;

const FIELD = (key: string) => new RegExp(`^${key}:[ \\t]*(.*)$`, "m");

function toScalar(value: string) {
  const isPlain =
    PLAIN_SCALAR.test(value) &&
    value === value.trim() &&
    !/^(?:true|false|null|~|[\d.+-]+)$/i.test(value);
  return isPlain ? value : JSON.stringify(value);
}

export function setField(frontmatter: string, key: string, value: string) {
  const line = value ? `${key}: ${toScalar(value)}` : "";
  if (FIELD(key).test(frontmatter)) {
    return line
      ? frontmatter.replace(FIELD(key), () => line)
      : frontmatter.replace(new RegExp(`^${key}:.*\\n`, "m"), "");
  }
  return line
    ? frontmatter.replace(/\n---\n/, () => `\n${line}\n---\n`)
    : frontmatter;
}
