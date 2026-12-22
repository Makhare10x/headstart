import type { GitRepo, Localized, Operation } from './types';

/** The operation waiting in `repo.merge`, or `null` when nothing waits. */
export function waitingOperation(repo: GitRepo): Operation | null {
  if (repo.merge) return repo.merge.kind ?? 'merge';
  return repo.sequence?.kind ?? null;
}

/** The command that finishes the waiting operation once every conflict is fixed. */
export function finishCommand(operation: Operation): string {
  switch (operation) {
    case 'merge':
      return 'git commit';
    case 'stash':
      return 'git stash drop';
    default:
      return `git ${operation} --continue`;
  }
}

/** The command that undoes the waiting operation, or `null` when there is none (a stash). */
export function abortCommand(operation: Operation): string | null {
  return operation === 'stash' ? null : `git ${operation} --abort`;
}

/** The operation's name: English, and Georgian in the nominative and genitive cases. */
const NAMES: Record<Operation, { en: string; ka: string; kaOf: string }> = {
  merge: { en: 'merge', ka: 'გაერთიანება', kaOf: 'გაერთიანების' },
  'cherry-pick': {
    en: 'cherry-pick',
    ka: 'ამორჩევა (cherry-pick)',
    kaOf: 'ამორჩევის (cherry-pick)',
  },
  revert: { en: 'revert', ka: 'გაუქმება (revert)', kaOf: 'გაუქმების (revert)' },
  rebase: { en: 'rebase', ka: 'ბაზის შეცვლა (rebase)', kaOf: 'ბაზის შეცვლის (rebase)' },
  stash: { en: 'stash', ka: 'გადანახვა (stash)', kaOf: 'გადანახვის (stash)' },
};

/** "Every conflict is resolved" advice for the operation, shown after the last `git add`. */
export function resolvedTip(operation: Operation): Localized {
  if (operation === 'merge') {
    return {
      en: 'Every conflict is resolved. Run git commit to finish the merge.',
      ka: 'ყველა კონფლიქტი გადაწყვეტილია. გაერთიანების დასასრულებლად გაუშვი git commit.',
    };
  }
  if (operation === 'stash') {
    return {
      en: 'Every conflict is resolved. The stash entry is still saved: remove it with git stash drop when you no longer need it.',
      ka: 'ყველა კონფლიქტი გადაწყვეტილია. გადანახვის (stash) ჩანაწერი ისევ შენახულია: როცა აღარ დაგჭირდება, git stash drop-ით წაშალე.',
    };
  }
  const command = finishCommand(operation);
  return {
    en: `Every conflict is resolved. Run ${command} to go on with the ${NAMES[operation].en}.`,
    ka: `ყველა კონფლიქტი გადაწყვეტილია. ${NAMES[operation].kaOf} გასაგრძელებლად გაუშვი ${command}.`,
  };
}

/** "Finish it or undo it" advice for a command that cannot run while an operation waits. */
export function waitingTip(operation: Operation): Localized {
  if (operation === 'merge') {
    return {
      en: 'A merge is waiting. Finish it with git commit, or undo it with git merge --abort.',
      ka: 'გაერთიანება დაუსრულებელია. დაასრულე git commit-ით ან გააუქმე git merge --abort-ით.',
    };
  }
  if (operation === 'stash') {
    return {
      en: 'The stashed changes clashed with yours. Fix the conflicts and git add the files first.',
      ka: 'გადანახული ცვლილებები (stash) შენს ცვლილებებს დაეჯახა. ჯერ კონფლიქტები გაასწორე და ფაილები git add-ით მოამზადე.',
    };
  }
  const name = NAMES[operation];
  return {
    en: `A ${name.en} is waiting. Fix the conflicts, git add the files and run ${finishCommand(operation)}, or undo it with ${abortCommand(operation)}.`,
    ka: `${name.ka} დაუსრულებელია. გაასწორე კონფლიქტები, ფაილები git add-ით მოამზადე და გაუშვი ${finishCommand(operation)}, ან გააუქმე ${abortCommand(operation)}-ით.`,
  };
}
