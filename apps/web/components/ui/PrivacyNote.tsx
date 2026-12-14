import { useTranslations } from 'next-intl';

/** Tells learners where their progress lives: only in this browser, with nothing sent anywhere. */
export function PrivacyNote() {
  const t = useTranslations('privacy');
  const levels = useTranslations('levels');
  return (
    <aside
      aria-label={t('label')}
      className="rounded-md border-2 border-dashed border-ink/25 px-4 py-3 text-xs text-ink-soft"
    >
      {t('text', { reset: levels('reset') })}
    </aside>
  );
}
