import type { Localized } from './types';

/** A Git word in both languages, with a one-sentence meaning and the concept page that explains it. */
export interface GlossaryEntry {
  term: Localized;
  meaning: Localized;
  /** Concept slug. */
  concept: string;
}

/** Git words learners meet first, in the order the game introduces them. */
export const glossary: GlossaryEntry[] = [
  {
    term: { en: 'terminal', ka: 'ტერმინალი' },
    meaning: {
      en: 'The text window where you type commands.',
      ka: 'ტექსტური ფანჯარა, სადაც ბრძანებებს კრეფ.',
    },
    concept: 'terminal',
  },
  {
    term: { en: 'option, flag', ka: 'პარამეტრი, ფლაგი' },
    meaning: {
      en: 'A word starting with `-` that changes what a command does, like `-m`.',
      ka: '`-`-ით დაწყებული სიტყვა, რომელიც ბრძანების მოქმედებას ცვლის, მაგალითად, `-m`.',
    },
    concept: 'terminal',
  },
  {
    term: { en: 'repository', ka: 'რეპოზიტორი' },
    meaning: {
      en: 'A project folder that Git watches, with its whole history in `.git`.',
      ka: 'პროექტის საქაღალდე, რომელსაც Git თვალყურს ადევნებს; მთელი ისტორია `.git`-შია.',
    },
    concept: 'repository',
  },
  {
    term: { en: 'working directory', ka: 'სამუშაო საქაღალდე' },
    meaning: {
      en: 'The files as you see and edit them right now.',
      ka: 'ფაილები ისე, როგორც მათ ახლა ხედავ და ასწორებ.',
    },
    concept: 'three-areas',
  },
  {
    term: { en: 'staging area, index', ka: 'მოსამზადებელი არე, ინდექსი' },
    meaning: {
      en: 'The changes picked for the next commit.',
      ka: 'ცვლილებები, რომლებიც შემდეგი კომიტისთვის შეარჩიე.',
    },
    concept: 'staging',
  },
  {
    term: { en: 'stage', ka: 'მომზადება' },
    meaning: {
      en: 'To put a change in the staging area, with `git add`.',
      ka: 'ცვლილების მოსამზადებელ არეში ჩადება `git add`-ით.',
    },
    concept: 'staging',
  },
  {
    term: { en: 'tracked / untracked file', ka: 'თვალყურდევნებული / უცნობი ფაილი' },
    meaning: {
      en: 'A file Git has saved before / a new file Git has never saved.',
      ka: 'ფაილი, რომელიც Git-ს უკვე შეუნახავს / ახალი ფაილი, რომელიც Git-ს არასოდეს შეუნახავს.',
    },
    concept: 'three-areas',
  },
  {
    term: { en: 'commit', ka: 'კომიტი' },
    meaning: {
      en: 'A saved snapshot of the project, with a message.',
      ka: 'პროექტის შენახული სნეპშოტი, მესიჯით.',
    },
    concept: 'commits',
  },
  {
    term: { en: 'commit message', ka: 'კომიტის მესიჯი' },
    meaning: {
      en: 'A short text saying what a commit changes.',
      ka: 'მოკლე ტექსტი, რომელიც ამბობს, რას ცვლის კომიტი.',
    },
    concept: 'commits',
  },
  {
    term: { en: 'hash', ka: 'ჰეში' },
    meaning: {
      en: "A commit's id, like `a2ab65f`, computed from its contents.",
      ka: 'კომიტის იდენტიფიკატორი, მაგალითად, `a2ab65f`, რომელიც მისი შიგთავსიდან გამოითვლება.',
    },
    concept: 'commits',
  },
  {
    term: { en: 'parent', ka: 'მშობელი' },
    meaning: {
      en: 'The commit that came just before another one.',
      ka: 'კომიტი, რომელიც უშუალოდ სხვა კომიტის წინ იყო.',
    },
    concept: 'history',
  },
  {
    term: { en: 'history, log', ka: 'ისტორია, ლოგი' },
    meaning: {
      en: 'The chain of commits that led to where you are.',
      ka: 'კომიტების ჯაჭვი, რომელმაც აქამდე მოგიყვანა.',
    },
    concept: 'history',
  },
  {
    term: { en: 'diff', ka: 'diff, განსხვავება' },
    meaning: {
      en: 'The lines added and removed between two versions.',
      ka: 'ორ ვერსიას შორის დამატებული და წაშლილი ხაზები.',
    },
    concept: 'diff',
  },
  {
    term: { en: 'restore', ka: 'აღდგენა' },
    meaning: {
      en: 'To put a file back to a saved version, with `git restore`.',
      ka: 'ფაილის შენახულ ვერსიაზე დაბრუნება `git restore`-ით.',
    },
    concept: 'undo',
  },
  {
    term: { en: 'branch', ka: 'ბრანჩი' },
    meaning: {
      en: 'A movable name that points at a commit and follows new commits.',
      ka: 'მოძრავი სახელი, რომელიც კომიტზე მიუთითებს და ახალ კომიტებს მისდევს.',
    },
    concept: 'branches',
  },
  {
    term: { en: 'switch, check out', ka: 'გადართვა' },
    meaning: {
      en: 'To move onto another branch or commit.',
      ka: 'სხვა ბრანჩზე ან კომიტზე გადასვლა.',
    },
    concept: 'switching',
  },
  {
    term: { en: 'HEAD', ka: 'HEAD' },
    meaning: {
      en: 'Git\'s "you are here" marker: usually the current branch.',
      ka: 'Git-ის ნიშანი „შენ აქ ხარ“: ჩვეულებრივ, მიმდინარე ბრანჩი.',
    },
    concept: 'head',
  },
  {
    term: { en: 'detached HEAD', ka: 'მოწყვეტილი HEAD' },
    meaning: {
      en: 'HEAD pointing straight at a commit instead of a branch.',
      ka: 'HEAD, რომელიც ბრანჩის ნაცვლად პირდაპირ კომიტზე მიუთითებს.',
    },
    concept: 'head',
  },
  {
    term: { en: 'merge', ka: 'გაერთიანება' },
    meaning: {
      en: 'Bringing the commits of one branch into another.',
      ka: 'ერთი ბრანჩის კომიტების მეორე ბრანჩში გადმოტანა.',
    },
    concept: 'merging',
  },
  {
    term: { en: 'fast-forward', ka: 'fast-forward' },
    meaning: {
      en: 'A merge that only moves your branch forward, because it had nothing new.',
      ka: 'გაერთიანება, რომელიც შენს ბრანჩს მხოლოდ წინ გადაწევს, რადგან მასზე ახალი არაფერი იყო.',
    },
    concept: 'merging',
  },
  {
    term: { en: 'merge commit', ka: 'გაერთიანების კომიტი' },
    meaning: {
      en: 'A commit with two parents that joins two branches.',
      ka: 'ორმშობლიანი კომიტი, რომელიც ორ ბრანჩს აერთებს.',
    },
    concept: 'merging',
  },
  {
    term: { en: 'conflict', ka: 'კონფლიქტი' },
    meaning: {
      en: 'Both branches changed the same lines, so you choose the result.',
      ka: 'ორივე ბრანჩმა ერთი და იგივე ხაზები შეცვალა, ამიტომ შედეგს შენ ირჩევ.',
    },
    concept: 'merging',
  },
  {
    term: { en: 'amend', ka: 'amend (კომიტის ჩანაცვლება)' },
    meaning: {
      en: 'Replace the last commit with a new one, with `git commit --amend`.',
      ka: 'ბოლო კომიტის ახლით ჩანაცვლება `git commit --amend`-ით.',
    },
    concept: 'reset',
  },
  {
    term: { en: 'reset', ka: 'reset (უკან გადაწევა)' },
    meaning: {
      en: 'Move a branch back to an older commit; the mode decides what happens to the changes.',
      ka: 'ბრანჩის უფრო ძველ კომიტზე დაბრუნება; რეჟიმი წყვეტს, რა მოუვა ცვლილებებს.',
    },
    concept: 'reset',
  },
  {
    term: { en: 'revert', ka: 'revert (გაუქმების კომიტი)' },
    meaning: {
      en: 'A new commit that undoes an older one, without rewriting history.',
      ka: 'ახალი კომიტი, რომელიც ძველს აუქმებს ისტორიის გადაწერის გარეშე.',
    },
    concept: 'revert',
  },
  {
    term: { en: 'rebase', ka: 'rebase (ბრანჩის გადატანა)' },
    meaning: {
      en: 'Replay the commits of a branch on top of another branch, as new copies.',
      ka: 'ბრანჩის კომიტების სხვა ბრანჩის თავზე თავიდან აწყობა, ახალი ასლების სახით.',
    },
    concept: 'rebase',
  },
  {
    term: { en: 'cherry-pick', ka: 'cherry-pick (კომიტის კოპირება)' },
    meaning: {
      en: 'Copy one commit onto the branch you are on.',
      ka: 'ერთი კომიტის კოპირება იმ ბრანჩზე, რომელზეც დგახარ.',
    },
    concept: 'cherry-pick',
  },
  {
    term: { en: 'stash', ka: 'stash (გადადებული ცვლილებები)' },
    meaning: {
      en: 'A drawer for uncommitted changes, to bring back later.',
      ka: 'უჯრა დაუკომიტებელი ცვლილებებისთვის, რომ მოგვიანებით დააბრუნო.',
    },
    concept: 'stash',
  },
];
