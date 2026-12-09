/**
 * Shell commands behind the file buttons in the sandbox. The buttons type real commands into
 * the terminal, so learners see how to do the same thing by hand.
 */

/** Wraps text in double quotes, escaping what the shell would treat specially. */
export function shellQuote(text: string): string {
  return `"${text.replace(/["\\$`]/g, '\\$&')}"`;
}

/** Quotes a path only when it needs it, so simple names stay readable: notes.txt. */
export function shellPath(path: string): string {
  return /^[\w./-]+$/.test(path) ? path : shellQuote(path);
}

/** Cleans a typed file name: trims spaces and leading slashes. Returns `null` when empty. */
export function cleanFileName(name: string): string | null {
  const cleaned = name.trim().replace(/^\/+/, '');
  return cleaned === '' || cleaned.endsWith('/') ? null : cleaned;
}

export const createFileCommand = (path: string, text: string) =>
  text === '' ? `touch ${shellPath(path)}` : `echo ${shellQuote(text)} > ${shellPath(path)}`;

export const appendLineCommand = (path: string, text: string) =>
  `echo ${shellQuote(text)} >> ${shellPath(path)}`;

export const replaceFileCommand = (path: string, text: string) =>
  `echo ${shellQuote(text)} > ${shellPath(path)}`;

export const deleteFileCommand = (path: string) => `rm ${shellPath(path)}`;
