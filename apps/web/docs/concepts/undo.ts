import type { Concept } from '../types';

const SETUP = ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'];

export const undo: Concept = {
  slug: 'undo',
  world: 1,
  commands: [
    'git restore <file>',
    'git restore --staged <file>',
    'git restore --source=<commit> <file>',
  ],
  levels: ['1.6'],
  related: ['three-areas', 'staging', 'diff'],
  examples: {
    discard: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: [...SETUP, 'echo "- ketchup" >> recipe.txt'],
      commands: ['git status -s', 'git restore recipe.txt', 'git status -s', 'cat recipe.txt'],
    },
    unstage: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: [...SETUP, 'echo "1234" > passwords.txt', 'git add .'],
      commands: ['git status -s', 'git restore --staged passwords.txt', 'git status -s'],
    },
    source: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: [...SETUP, 'echo "- cheese" >> recipe.txt', 'git commit -am "Add cheese"'],
      commands: ['git restore --source=HEAD~1 recipe.txt', 'cat recipe.txt', 'git status -s'],
    },
  },
  text: {
    en: {
      title: 'Undoing changes',
      summary:
        'git restore puts files back: it throws away edits in the working directory, or takes a file out of the staging area. Know which one you need before you run it.',
      body: [
        { type: 'h', text: 'Two kinds of undo' },
        {
          type: 'p',
          text: 'Mistakes happen in two of the [three areas](three-areas), and `git restore` has a form for each:',
        },
        {
          type: 'table',
          head: ['You want to', 'Command', 'Your edits'],
          rows: [
            ['Throw away an edit you have not staged', '`git restore <file>`', 'Gone for good'],
            [
              'Take a file out of the staging area',
              '`git restore --staged <file>`',
              'Kept in the working directory',
            ],
            [
              'Bring back an older version of a file',
              '`git restore --source=<commit> <file>`',
              'Replaced by that version',
            ],
          ],
        },
        { type: 'h', text: 'Throw away an edit' },
        {
          type: 'p',
          text: '`git restore <file>` makes the file in the working directory match the staging area again (which, if you staged nothing, matches the last commit).',
        },
        {
          type: 'example',
          example: 'discard',
          caption: 'The ketchup is gone; recipe.txt is back to its saved version.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'This is one of the few Git commands that loses work for real. The thrown-away edit was never saved, so Git cannot bring it back. Run [git diff](diff) first if you are not sure.',
        },
        { type: 'h', text: 'Unstage a file' },
        {
          type: 'p',
          text: '`git restore --staged <file>` takes the file out of the next commit. Nothing in the working directory changes, so it is always safe.',
        },
        {
          type: 'example',
          example: 'unstage',
          caption: 'passwords.txt leaves the staging area but stays on disk, untracked again.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Use both flags, `--staged --worktree`, to unstage and throw away in one step.',
        },
        { type: 'h', text: 'Bring back an older version' },
        {
          type: 'p',
          text: '`--source` picks the commit to copy from. The file in the working directory becomes that old version; your history does not change, and you can commit the old version as a new change.',
        },
        {
          type: 'example',
          example: 'source',
          caption:
            'recipe.txt goes back to how it was one commit ago. Git now sees that as a change.',
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Mixing up the two forms. Without `--staged`, `git restore` deletes your edits. Read the command twice before pressing Enter.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Older guides use `git checkout -- <file>` and `git reset HEAD <file>`. They still work in real Git, but `git restore` says what it does more clearly.',
        },
      ],
    },
    ka: {
      title: 'ცვლილებების გაუქმება',
      summary:
        'git restore ფაილებს აბრუნებს: სამუშაო საქაღალდეში შესწორებებს გადაყრის, ან ფაილს მოსამზადებელი არიდან იღებს. გაშვებამდე იცოდე, რომელი გჭირდება.',
      body: [
        { type: 'h', text: 'გაუქმების ორი სახე' },
        {
          type: 'p',
          text: 'შეცდომა [სამი არიდან](three-areas) ორში ხდება და `git restore`-ს თითოეულისთვის თავისი ფორმა აქვს:',
        },
        {
          type: 'table',
          head: ['გინდა', 'ბრძანება', 'შენი შესწორებები'],
          rows: [
            [
              'გადაყარო შესწორება, რომელიც არ მოგიმზადებია',
              '`git restore <file>`',
              'სამუდამოდ იკარგება',
            ],
            [
              'ამოიღო ფაილი მოსამზადებელი არიდან',
              '`git restore --staged <file>`',
              'სამუშაო საქაღალდეში რჩება',
            ],
            [
              'დააბრუნო ფაილის ძველი ვერსია',
              '`git restore --source=<commit> <file>`',
              'იმ ვერსიით იცვლება',
            ],
          ],
        },
        { type: 'h', text: 'შესწორების გადაყრა' },
        {
          type: 'p',
          text: '`git restore <file>` სამუშაო საქაღალდეში ფაილს ისევ მოსამზადებელ არეს უთანაბრებს (თუ არაფერი მოგიმზადებია, ბოლო კომიტს).',
        },
        {
          type: 'example',
          example: 'discard',
          caption: 'კეტჩუპი გაქრა; recipe.txt შენახულ ვერსიას დაუბრუნდა.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ეს Git-ის იმ იშვიათ ბრძანებათაგანია, რომლებსაც სამუშაოს ნამდვილად დაკარგვა შეუძლია. გადაყრილი შესწორება არასოდეს შენახულა, ამიტომ Git მას ვეღარ დააბრუნებს. თუ არ ხარ დარწმუნებული, ჯერ [git diff](diff) გაუშვი.',
        },
        { type: 'h', text: 'ფაილის მომზადების გაუქმება' },
        {
          type: 'p',
          text: '`git restore --staged <file>` ფაილს შემდეგი კომიტიდან იღებს. სამუშაო საქაღალდეში არაფერი იცვლება, ამიტომ ყოველთვის უსაფრთხოა.',
        },
        {
          type: 'example',
          example: 'unstage',
          caption:
            'passwords.txt მოსამზადებელ არეს ტოვებს, მაგრამ დისკზე რჩება და Git-ისთვის ისევ უცნობია.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'ორივე პარამეტრი, `--staged --worktree`, ერთად გამოიყენე, რომ ერთი ნაბიჯით მომზადებაც გააუქმო და შესწორებაც გადაყარო.',
        },
        { type: 'h', text: 'ძველი ვერსიის დაბრუნება' },
        {
          type: 'p',
          text: '`--source` ირჩევს კომიტს, საიდანაც ფაილი უნდა აიღოს. სამუშაო საქაღალდეში ფაილი იმ ძველ ვერსიად იქცევა; ისტორია არ იცვლება და ძველი ვერსია შეგიძლია ახალ ცვლილებად დააკომიტო.',
        },
        {
          type: 'example',
          example: 'source',
          caption:
            'recipe.txt ერთი კომიტით ადრინდელ მდგომარეობას უბრუნდება. Git ამას ცვლილებად ხედავს.',
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'ორი ფორმის არევა. `--staged`-ის გარეშე `git restore` შენს შესწორებებს შლის. Enter-მდე ბრძანება ორჯერ წაიკითხე.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ძველ სახელმძღვანელოებში `git checkout -- <file>` და `git reset HEAD <file>` წერია. ნამდვილ Git-ში ისინი ისევ მუშაობს, მაგრამ `git restore` უფრო გასაგებად ამბობს, რას აკეთებს.',
        },
      ],
    },
  },
};
