const SECRET_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "GitHub token", regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/ },
  { label: "OpenAI/API key", regex: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { label: "AWS access key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: "Private key", regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

export function detectPossibleSecrets(text: string): string[] {
  const hits: string[] = [];
  for (const { label, regex } of SECRET_PATTERNS) {
    if (regex.test(text)) {
      hits.push(label);
    }
  }
  return hits;
}
