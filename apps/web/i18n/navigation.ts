import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/** Language-aware `Link` and `usePathname`: they add and read the `/ka` or `/en` prefix. */
export const { Link, usePathname } = createNavigation(routing);
