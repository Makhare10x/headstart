/**
 * Georgian text uses a real Georgian word for borrowed Git terms, with the English word in
 * brackets the first time: ანაბეჭდი (snapshot), გადანახვა (stash). This finds English terms (or
 * old transliterations) left in Georgian prose. Commands (`git stash pop`, `--soft`), code in
 * backticks, the English in brackets and link targets are fine and are skipped.
 */
const ENGLISH_TERMS =
  /\b(snapshots?|untracked|fast-forward|stash|rebase|cherry-pick|amend|revert|reset|diff|detached)\b/i;
/** Transliterations that were replaced by Georgian words. */
const OLD_FORMS = /სნეპშოტ/;

export function untranslatedTerms(text: string): string[] {
  if (!/[ა-ჿ]/.test(text)) return [];
  const prose = text
    .replace(/`[^`]*`/g, ' ')
    .replace(/\]\([^)]*\)/g, '] ')
    .replace(/\([^()]*\)/g, ' ')
    // ICU parts of interface messages: arguments like {reset} and select keys like `revert {`.
    .replace(/\{[a-z_]+(?:, (?:select|plural),)?\}?/g, ' ')
    .replace(/\b[a-z_]+ \{/g, ' {')
    .replace(/\b(?:cherry_pick|stash@\{\d+\})/g, ' ')
    .replace(/git [a-z-]+(?: (?:-{1,2}[\w-]+|<[^>]+>|[\w~^.@{}/-]+))*/g, ' ')
    .replace(/-{1,2}[a-z][\w-]*/g, ' ');
  const found: string[] = [];
  const english = prose.match(ENGLISH_TERMS);
  if (english) found.push(english[0]);
  const old = prose.match(OLD_FORMS);
  if (old) found.push(old[0]);
  return found;
}
