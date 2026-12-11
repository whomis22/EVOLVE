/** Usernames: 3 to 20 characters, lowercase letters, numbers, dots and underscores. */
export const USERNAME_RULE = '3 to 20 characters: letters, numbers, . and _';

export function cleanUsername(raw: string) {
  return raw.replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20);
}

export function usernameOk(u: string) {
  return /^[a-z0-9._]{3,20}$/.test(u) && !/^[._]|[._]$/.test(u) && !u.includes('..');
}

/** A suggestion from the person's name, e.g. "Yana Banana" -> "yanabanana". */
export function suggestUsername(name: string) {
  return cleanUsername(name.replace(/\s+/g, ''));
}
