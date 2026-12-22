import type { CommandDoc } from '../types';

const RECIPE = { 'recipe.txt': 'Khachapuri\n' };
const TWO_COMMITS = [
  'git init',
  'git add recipe.txt',
  'git commit -m "Add recipe"',
  'echo "- cheese" >> recipe.txt',
  'git commit -am "Add cheese"',
];
/** side has two commits; main has one of its own. HEAD is on side. */
const FORKED = [
  ...TWO_COMMITS,
  'git switch -c side',
  'echo "salt" > salt.txt',
  'git add salt.txt',
  'git commit -m "Add salt"',
  'echo "pepper" > pepper.txt',
  'git add pepper.txt',
  'git commit -m "Add pepper"',
  'git switch main',
  'echo "- egg" >> recipe.txt',
  'git commit -am "Add egg"',
];

export const gitReset: CommandDoc = {
  slug: 'git-reset',
  name: 'git reset',
  group: 'git',
  forms: [
    {
      syntax: 'git reset [<mode>] <commit>',
      text: {
        en: 'Move the current branch to another commit. The mode decides what happens to the staging area and your files.',
        ka: 'მიმდინარე ბრანჩს სხვა კომიტზე გადაწევს. რეჟიმი წყვეტს, რა მოუვა მოსამზადებელ არეს და შენს ფაილებს.',
      },
    },
    {
      syntax: 'git reset',
      text: {
        en: 'Unstage everything: the staging area goes back to the last commit. Your files stay as they are.',
        ka: 'ყველაფერს მოამზადებლიდან ხსნის: მოსამზადებელი არე ბოლო კომიტს უბრუნდება. ფაილები უცვლელი რჩება.',
      },
    },
    {
      syntax: 'git reset [<commit>] [--] <file>...',
      text: {
        en: 'Unstage files: they take the version from the last commit (or the commit you name) in the staging area only.',
        ka: 'ფაილებს მოამზადებლიდან ხსნის: მოსამზადებელ არეში ისინი ბოლო კომიტის (ან მითითებული კომიტის) ვერსიას იღებს.',
      },
    },
  ],
  options: [
    {
      flag: '--soft',
      text: {
        en: 'Move the branch only. The changes of the commits you step over stay staged.',
        ka: 'მხოლოდ ბრანჩს გადაწევს. გამოტოვებული კომიტების ცვლილებები მომზადებული რჩება.',
      },
    },
    {
      flag: '--mixed',
      text: {
        en: 'Move the branch and reset the staging area; the changes stay in your files, unstaged (the default).',
        ka: 'ბრანჩს გადაწევს და მოსამზადებელ არეს აბრუნებს; ცვლილებები ფაილებში რჩება, მოუმზადებელი (ნაგულისხმევი).',
      },
    },
    {
      flag: '--hard',
      text: {
        en: 'Move the branch and make the staging area and your files match the commit. Uncommitted changes are lost.',
        ka: 'ბრანჩს გადაწევს და მოსამზადებელ არეს და ფაილებს კომიტს ამსგავსებს. დაუკომიტებელი ცვლილებები იკარგება.',
      },
    },
    {
      flag: '-q, --quiet',
      text: { en: 'Print nothing.', ka: 'არაფერს ბეჭდავს.' },
    },
  ],
  concepts: ['reset', 'three-areas', 'undo'],
  examples: {
    soft: {
      files: RECIPE,
      setup: TWO_COMMITS,
      commands: ['git reset --soft HEAD~1', 'git status -s', 'git log --oneline'],
    },
  },
  text: {
    en: {
      summary:
        'Moves your branch back (or to any commit). --soft keeps the changes staged, --mixed keeps them in your files, --hard throws them away.',
      body: [
        {
          type: 'example',
          example: 'soft',
          caption: 'The last commit is undone, and its change waits in the staging area.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'The three modes, and when to use [revert](revert) instead, are explained in [Rewriting history with reset](reset).',
        },
      ],
    },
    ka: {
      summary:
        'ბრანჩს უკან (ან ნებისმიერ კომიტზე) გადაწევს. --soft ცვლილებებს მომზადებულს ტოვებს, --mixed ფაილებში ტოვებს, --hard კი შლის.',
      body: [
        {
          type: 'example',
          example: 'soft',
          caption: 'ბოლო კომიტი გაუქმდა, მისი ცვლილება კი მოსამზადებელ არეში გელოდება.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'სამი რეჟიმი და ისიც, როდის სჯობს [გაუქმება (revert)](revert), ახსნილია გვერდზე [ისტორიის გადაწერა: უკან დაბრუნება (reset)](reset).',
        },
      ],
    },
  },
};

export const gitRevert: CommandDoc = {
  slug: 'git-revert',
  name: 'git revert',
  group: 'git',
  forms: [
    {
      syntax: 'git revert <commit>...',
      text: {
        en: 'Make a new commit that undoes the change of each commit you name.',
        ka: 'ქმნის ახალ კომიტს, რომელიც თითოეული მითითებული კომიტის ცვლილებას აუქმებს.',
      },
    },
    {
      syntax: 'git revert --continue | --skip | --abort',
      text: {
        en: 'After a conflict: finish, skip this commit, or cancel the whole revert.',
        ka: 'კონფლიქტის შემდეგ: დაასრულე, ეს კომიტი გამოტოვე ან მთელი გაუქმება (revert) შეწყვიტე.',
      },
    },
  ],
  options: [
    {
      flag: '--no-edit',
      text: {
        en: "Use Git's message as it is. HEADstart has no editor, so this is always the case.",
        ka: 'Git-ის შეტყობინებას უცვლელად იყენებს. HEADstart-ში რედაქტორი არ არის, ამიტომ ყოველთვის ასეა.',
      },
    },
    {
      flag: '-n, --no-commit',
      text: {
        en: 'Undo the change in your files and the staging area, but do not commit yet.',
        ka: 'ცვლილებას ფაილებსა და მოსამზადებელ არეში აუქმებს, მაგრამ ჯერ არ აკომიტებს.',
      },
    },
    {
      flag: '-m, --mainline <n>',
      text: {
        en: 'For a merge commit: which parent counts as "before" (usually 1).',
        ka: 'გაერთიანების კომიტისთვის: რომელი მშობელი ითვლება „მანამდე“ ვერსიად (ჩვეულებრივ 1).',
      },
    },
    {
      flag: '--continue',
      text: {
        en: 'Commit the resolved revert and go on.',
        ka: 'გადაწყვეტილ გაუქმებას (revert) აკომიტებს და აგრძელებს.',
      },
    },
    {
      flag: '--skip',
      text: {
        en: 'Drop the commit that stopped and go on.',
        ka: 'გაჩერებულ კომიტს ტოვებს და აგრძელებს.',
      },
    },
    {
      flag: '--abort',
      text: {
        en: 'Go back to how things were before the revert.',
        ka: 'გაუქმებამდე (revert) არსებულ მდგომარეობას აბრუნებს.',
      },
    },
  ],
  concepts: ['revert', 'reset'],
  examples: {
    revert: {
      files: RECIPE,
      setup: TWO_COMMITS,
      commands: ['git revert HEAD', 'cat recipe.txt', 'git log --oneline'],
    },
  },
  text: {
    en: {
      summary:
        'Undoes a commit by adding a new one that does the opposite. History stays as it is, so it is safe for shared commits.',
      body: [
        {
          type: 'example',
          example: 'revert',
          caption: 'The cheese is gone again, and both commits stay in history.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Why and when to revert instead of reset: [Undoing shared commits with revert](revert).',
        },
      ],
    },
    ka: {
      summary:
        'კომიტს აუქმებს ახალი კომიტით, რომელიც საპირისპიროს აკეთებს. ისტორია უცვლელი რჩება, ამიტომ საერთო კომიტებისთვის უსაფრთხოა.',
      body: [
        {
          type: 'example',
          example: 'revert',
          caption: 'ყველი ისევ გაქრა, ორივე კომიტი კი ისტორიაში რჩება.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'რატომ და როდის სჯობს გაუქმება (revert) უკან დაბრუნებას (reset): [საერთო კომიტების გაუქმება (revert)](revert).',
        },
      ],
    },
  },
};

export const gitCherryPick: CommandDoc = {
  slug: 'git-cherry-pick',
  name: 'git cherry-pick',
  group: 'git',
  forms: [
    {
      syntax: 'git cherry-pick <commit>...',
      text: {
        en: 'Copy each commit onto the branch you are on, as a new commit.',
        ka: 'თითოეულ კომიტს ახალ კომიტად აკოპირებს იმ ბრანჩზე, რომელზეც დგახარ.',
      },
    },
    {
      syntax: 'git cherry-pick <a>..<b>',
      text: {
        en: 'Copy the commits on b that a lacks, oldest first.',
        ka: 'აკოპირებს b-ს კომიტებს, რომლებიც a-ს არ აქვს, უძველესიდან დაწყებული.',
      },
    },
    {
      syntax: 'git cherry-pick --continue | --skip | --abort',
      text: {
        en: 'After a conflict: finish, skip this commit, or cancel the whole cherry-pick.',
        ka: 'კონფლიქტის შემდეგ: დაასრულე, ეს კომიტი გამოტოვე ან მთელი ამორჩევა (cherry-pick) გააუქმე.',
      },
    },
  ],
  options: [
    {
      flag: '-x',
      text: {
        en: 'Add a line "(cherry picked from commit ...)" to the message.',
        ka: 'შეტყობინებას უმატებს ხაზს: (cherry picked from commit ...).',
      },
    },
    {
      flag: '-n, --no-commit',
      text: {
        en: 'Apply the change to your files and the staging area without committing.',
        ka: 'ცვლილებას ფაილებსა და მოსამზადებელ არეში იყენებს, დაკომიტების გარეშე.',
      },
    },
    {
      flag: '--continue',
      text: {
        en: 'Commit the resolved pick and go on.',
        ka: 'გადაწყვეტილ კოპირებას აკომიტებს და აგრძელებს.',
      },
    },
    {
      flag: '--skip',
      text: {
        en: 'Drop the commit that stopped and go on.',
        ka: 'გაჩერებულ კომიტს ტოვებს და აგრძელებს.',
      },
    },
    {
      flag: '--abort',
      text: {
        en: 'Go back to how things were before the cherry-pick.',
        ka: 'ამორჩევამდე (cherry-pick) არსებულ მდგომარეობას აბრუნებს.',
      },
    },
  ],
  concepts: ['cherry-pick', 'rebase'],
  examples: {
    pick: {
      files: RECIPE,
      setup: FORKED,
      commands: ['git cherry-pick side~1', 'git log --oneline'],
    },
  },
  text: {
    en: {
      summary:
        'Copies one commit (or a few) from another branch onto yours. The copy has the same change and message, and a new hash.',
      body: [
        {
          type: 'example',
          example: 'pick',
          caption: 'main gets "Add salt", but not "Add pepper".',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'More in [Copying a commit with cherry-pick](cherry-pick).',
        },
      ],
    },
    ka: {
      summary:
        'სხვა ბრანჩიდან ერთ კომიტს (ან რამდენიმეს) შენს ბრანჩზე აკოპირებს. ასლს იგივე ცვლილება და შეტყობინება აქვს და ახალი ჰეში (hash).',
      body: [
        {
          type: 'example',
          example: 'pick',
          caption: 'main იღებს „Add salt“-ს, მაგრამ არა „Add pepper“-ს.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'მეტი გვერდზე [კომიტის ამორჩევა (cherry-pick)](cherry-pick).',
        },
      ],
    },
  },
};

export const gitRebase: CommandDoc = {
  slug: 'git-rebase',
  name: 'git rebase',
  group: 'git',
  forms: [
    {
      syntax: 'git rebase <branch>',
      text: {
        en: 'Replay the commits of your branch that <branch> lacks on top of it.',
        ka: 'შენი ბრანჩის კომიტებს, რომლებიც <ბრანჩს> არ აქვს, მის თავზე თავიდან აწყობს.',
      },
    },
    {
      syntax: 'git rebase <branch> <yours>',
      text: {
        en: 'Switch to <yours> first, then rebase it onto <branch>.',
        ka: 'ჯერ <yours>-ზე გადადის, მერე მას <ბრანჩის> თავზე გადაიტანს.',
      },
    },
    {
      syntax: 'git rebase --onto <new-base> <upstream>',
      text: {
        en: 'Replay the commits after <upstream> on top of <new-base> instead.',
        ka: '<upstream>-ის შემდეგ კომიტებს <new-base>-ის თავზე აწყობს.',
      },
    },
    {
      syntax: 'git rebase --continue | --skip | --abort',
      text: {
        en: 'After a conflict: go on, drop this commit, or go back to how things were.',
        ka: 'კონფლიქტის შემდეგ: გააგრძელე, ეს კომიტი გამოტოვე ან ყველაფერი წინა მდგომარეობას დაუბრუნე.',
      },
    },
  ],
  options: [
    {
      flag: '--onto <commit>',
      text: {
        en: 'Where the replayed commits go, if not onto the upstream itself.',
        ka: 'სად დაეწყოს გამეორებული კომიტები, თუ upstream-ის თავზე არა.',
      },
    },
    {
      flag: '--continue',
      text: {
        en: 'Commit the resolved step and replay the rest.',
        ka: 'გადაწყვეტილ ნაბიჯს აკომიტებს და დანარჩენს აწყობს.',
      },
    },
    {
      flag: '--skip',
      text: {
        en: 'Drop the commit that stopped and go on.',
        ka: 'გაჩერებულ კომიტს ტოვებს და აგრძელებს.',
      },
    },
    {
      flag: '--abort',
      text: {
        en: 'Put your branch back where it was before the rebase.',
        ka: 'ბრანჩს ბაზის შეცვლამდე (rebase) არსებულ ადგილზე აბრუნებს.',
      },
    },
  ],
  concepts: ['rebase', 'merging'],
  examples: {
    rebase: {
      files: RECIPE,
      setup: [...FORKED, 'git switch side'],
      commands: ['git rebase main', 'git log --oneline --graph --all'],
      graph: true,
    },
  },
  text: {
    en: {
      summary:
        'Moves your branch on top of another one by replaying its commits as new copies. History becomes one straight line, with no merge commit.',
      body: [
        {
          type: 'example',
          example: 'rebase',
          caption: 'side now starts from "Add egg".',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Conflicts during a rebase, and when not to rebase: [Rebasing a branch](rebase).',
        },
      ],
    },
    ka: {
      summary:
        'შენს ბრანჩს სხვა ბრანჩის თავზე გადაიტანს: მის კომიტებს ახალ ასლებად აწყობს. ისტორია ერთ სწორ ხაზად იქცევა, გაერთიანების კომიტის გარეშე.',
      body: [
        {
          type: 'example',
          example: 'rebase',
          caption: 'side ახლა „Add egg“-დან იწყება.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'კონფლიქტები ბაზის შეცვლისას (rebase) და როდის არ უნდა გამოიყენო: [ბრანჩის ბაზის შეცვლა (rebase)](rebase).',
        },
      ],
    },
  },
};

export const gitStash: CommandDoc = {
  slug: 'git-stash',
  name: 'git stash',
  group: 'git',
  forms: [
    {
      syntax: 'git stash [push] [-m <message>]',
      text: {
        en: 'Save your uncommitted changes as a new entry and clean your files.',
        ka: 'დაუკომიტებელ ცვლილებებს ახალ ჩანაწერად ინახავს და ფაილებს ასუფთავებს.',
      },
    },
    {
      syntax: 'git stash list',
      text: {
        en: 'List the saved entries, newest first.',
        ka: 'შენახულ ჩანაწერებს ჩამოთვლის, უახლესიდან.',
      },
    },
    {
      syntax: 'git stash show [-p] [<stash>]',
      text: {
        en: 'Show what an entry changes, as a summary or (with -p) as a diff.',
        ka: 'გაჩვენებს, რას ცვლის ჩანაწერი: მოკლედ ან (-p-ით) განსხვავების (diff) სახით.',
      },
    },
    {
      syntax: 'git stash pop [<stash>]',
      text: {
        en: 'Put an entry back into your files and remove it from the stash.',
        ka: 'ჩანაწერს ფაილებში აბრუნებს და გადანახვიდან (stash) შლის.',
      },
    },
    {
      syntax: 'git stash apply [<stash>]',
      text: {
        en: 'Put an entry back into your files and keep it in the stash.',
        ka: 'ჩანაწერს ფაილებში აბრუნებს და გადანახვაში (stash) ტოვებს.',
      },
    },
    {
      syntax: 'git stash drop [<stash>] | git stash clear',
      text: {
        en: 'Throw one entry away, or all of them.',
        ka: 'ერთ ჩანაწერს ან ყველას ერთად შლის.',
      },
    },
  ],
  options: [
    {
      flag: '-u, --include-untracked',
      text: {
        en: 'Save new, untracked files too.',
        ka: 'ახალ, თვალყურდაუდევნელ (untracked) ფაილებსაც ინახავს.',
      },
    },
    {
      flag: '-m, --message <message>',
      text: {
        en: 'A name for the entry instead of "WIP on <branch>".',
        ka: 'ჩანაწერის სახელი, „WIP on <branch>“-ის ნაცვლად.',
      },
    },
    {
      flag: '--index',
      text: {
        en: 'With pop or apply: also restore what was staged.',
        ka: 'pop-თან ან apply-თან ერთად: მომზადებულსაც აბრუნებს.',
      },
    },
    {
      flag: '-q, --quiet',
      text: { en: 'Print less.', ka: 'ნაკლებს ბეჭდავს.' },
    },
  ],
  concepts: ['stash', 'three-areas'],
  examples: {
    roundTrip: {
      files: RECIPE,
      setup: [...TWO_COMMITS, 'echo "- butter" >> recipe.txt'],
      commands: ['git stash', 'git stash list', 'cat recipe.txt', 'git stash pop'],
    },
  },
  text: {
    en: {
      summary:
        'Puts uncommitted changes aside in a drawer and cleans your files; git stash pop brings them back.',
      body: [
        {
          type: 'example',
          example: 'roundTrip',
          caption: 'The butter line goes into the stash and comes back with pop.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'When stashing helps, and what to do when a pop conflicts: [Parking work with stash](stash).',
        },
      ],
    },
    ka: {
      summary:
        'დაუკომიტებელ ცვლილებებს უჯრაში გადადებს და ფაილებს ასუფთავებს; git stash pop მათ აბრუნებს.',
      body: [
        {
          type: 'example',
          example: 'roundTrip',
          caption: 'კარაქის ხაზი გადანახვაში (stash) მიდის და pop-ით ბრუნდება.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'როდის გამოგადგება გადანახვა (stash) და რა ქნა, თუ pop კონფლიქტს იწვევს: [სამუშაოს გადანახვა (stash)](stash).',
        },
      ],
    },
  },
};
