import type { Concept } from '../types';

const BOOK = { 'book.txt': 'Recipe book\n' };
/** Three commits: the book, a soup recipe, and debug notes that should never have been committed. */
const THREE = [
  'git init',
  'git add .',
  'git commit -m "Start the book"',
  'echo "Soup: water, beets" > soup.txt',
  'git add soup.txt',
  'git commit -m "Add the soup recipe"',
  'echo "testing 123" > debug.txt',
  'git add debug.txt',
  'git commit -m "Add debug notes"',
];

export const reset: Concept = {
  slug: 'reset',
  world: 4,
  commands: [
    'git commit --amend',
    'git reset --soft <commit>',
    'git reset <commit>',
    'git reset --hard <commit>',
  ],
  levels: ['4.1', '4.2'],
  related: ['revert', 'commits', 'three-areas'],
  examples: {
    amend: {
      files: { 'menu.txt': 'Menu\n', 'desserts.txt': 'Desserts\n' },
      setup: [
        'git init',
        'git add menu.txt',
        'git commit -m "Start the menu"',
        'echo "- see desserts.txt" >> menu.txt',
        'git commit -am "Link the dessrt list"',
      ],
      commands: [
        'git add desserts.txt',
        'git commit --amend -m "Link the dessert list"',
        'git log --oneline',
      ],
    },
    soft: {
      files: BOOK,
      setup: THREE,
      commands: ['git reset --soft HEAD~1', 'git status', 'git log --oneline'],
      graph: true,
    },
    mixed: {
      files: BOOK,
      setup: THREE,
      commands: ['git reset HEAD~1', 'git status -s'],
    },
    hard: {
      files: BOOK,
      setup: THREE,
      commands: ['git reset --hard HEAD~1', 'ls', 'git status'],
      graph: true,
    },
  },
  text: {
    en: {
      title: 'Rewriting history with reset',
      summary:
        'git commit --amend redoes the last commit, and git reset moves your branch back to an older commit. Its mode decides what happens to the changes you step over.',
      body: [
        { type: 'h', text: 'Redo the last commit' },
        {
          type: 'p',
          text: 'Made a typo in the message, or forgot a file? Stage what is missing and run `git commit --amend`. Git makes a new commit that **replaces** the last one: same place in history, new content and a new hash.',
        },
        {
          type: 'example',
          example: 'amend',
          caption: 'Still two commits: the misspelled one was replaced.',
        },
        { type: 'h', text: 'Move the branch back' },
        {
          type: 'p',
          text: '`git reset <commit>` moves the branch [HEAD](head) is on back to that commit. The commits after it are no longer on the branch. `HEAD~1` means "one commit before HEAD", `HEAD~2` two before.',
        },
        {
          type: 'p',
          text: 'The changes of those commits do not have to disappear. The mode says where they go, across the [three areas](three-areas):',
        },
        {
          type: 'table',
          head: ['Mode', 'Branch', 'Staging area', 'Your files'],
          rows: [
            ['`--soft`', 'moves back', 'keeps the changes', 'keep the changes'],
            ['`--mixed` (default)', 'moves back', 'goes back too', 'keep the changes'],
            ['`--hard`', 'moves back', 'goes back too', 'go back too: changes are gone'],
          ],
        },
        {
          type: 'example',
          example: 'soft',
          caption:
            '--soft: the debug notes are no longer a commit, but they wait in the staging area.',
        },
        {
          type: 'example',
          example: 'mixed',
          caption: '--mixed: the change is back in your folder, not staged.',
        },
        {
          type: 'example',
          example: 'hard',
          caption: '--hard: the commit and debug.txt are gone.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`git reset --hard` also throws away changes you never committed. Git cannot bring those back, so check `git status` first.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Amend and reset rewrite history. Use them only on commits nobody else has yet. To undo a commit your team already has, use [revert](revert).',
        },
      ],
    },
    ka: {
      title: 'ისტორიის გადაწერა: უკან დაბრუნება (reset)',
      summary:
        'git commit --amend ბოლო კომიტს თავიდან აკეთებს, git reset კი ბრანჩს უფრო ძველ კომიტზე აბრუნებს. მისი რეჟიმი წყვეტს, რა მოუვა ცვლილებებს, რომლებსაც გადაახტები.',
      body: [
        { type: 'h', text: 'ბოლო კომიტის თავიდან გაკეთება' },
        {
          type: 'p',
          text: 'შეტყობინებაში შეცდომა დაუშვი ან ფაილი დაგავიწყდა? მოამზადე, რაც აკლია, და გაუშვი `git commit --amend`. Git ქმნის ახალ კომიტს, რომელიც ბოლოს **ჩაანაცვლებს**: ისტორიაში იგივე ადგილი, ახალი შიგთავსი და ახალი ჰეში (hash).',
        },
        {
          type: 'example',
          example: 'amend',
          caption: 'კომიტი ისევ ორია: შეცდომიანი ჩანაცვლდა.',
        },
        { type: 'h', text: 'ბრანჩის უკან გადაწევა' },
        {
          type: 'p',
          text: '`git reset <კომიტი>` ბრანჩს, რომელზეც [HEAD](head) დგას, ამ კომიტზე აბრუნებს. მის შემდეგ კომიტები ბრანჩზე აღარ არის. `HEAD~1` ნიშნავს „ერთი კომიტით HEAD-მდე“, `HEAD~2` კი ორით.',
        },
        {
          type: 'p',
          text: 'ამ კომიტების ცვლილებები აუცილებლად არ ქრება. რეჟიმი წყვეტს, [სამი არიდან](three-areas) სად მოხვდება ისინი:',
        },
        {
          type: 'table',
          head: ['რეჟიმი', 'ბრანჩი', 'მოსამზადებელი არე', 'შენი ფაილები'],
          rows: [
            ['`--soft`', 'უკან გადადის', 'ცვლილებებს ინახავს', 'ცვლილებებს ინახავს'],
            ['`--mixed` (ნაგულისხმევი)', 'უკან გადადის', 'ისიც ბრუნდება', 'ცვლილებებს ინახავს'],
            ['`--hard`', 'უკან გადადის', 'ისიც ბრუნდება', 'ისინიც ბრუნდება: ცვლილებები ქრება'],
          ],
        },
        {
          type: 'example',
          example: 'soft',
          caption:
            '--soft: გამართვის ჩანაწერები აღარ არის კომიტი, მაგრამ მოსამზადებელ არეში გელოდება.',
        },
        {
          type: 'example',
          example: 'mixed',
          caption: '--mixed: ცვლილება საქაღალდეშია, მოუმზადებელი.',
        },
        {
          type: 'example',
          example: 'hard',
          caption: '--hard: კომიტი და debug.txt გაქრა.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`git reset --hard` დაუკომიტებელ ცვლილებებსაც შლის. Git მათ ვეღარ დააბრუნებს, ამიტომ ჯერ `git status` შეამოწმე.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'შესწორება (amend) და უკან დაბრუნება ისტორიას გადაწერს. გამოიყენე ისინი მხოლოდ იმ კომიტებზე, რომლებიც სხვას ჯერ არ აქვს. კომიტის გასაუქმებლად, რომელიც გუნდს უკვე აქვს, გამოიყენე [გაუქმება (revert)](revert).',
        },
      ],
    },
  },
};
