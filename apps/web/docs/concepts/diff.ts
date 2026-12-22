import type { Concept } from '../types';

const SETUP = [
  'git init',
  'git add menu.txt',
  'git commit -m "Add menu"',
  'echo "Tuesday: kharcho" >> menu.txt',
];

export const diff: Concept = {
  slug: 'diff',
  world: 1,
  commands: ['git diff', 'git diff --staged', 'git diff HEAD', 'git diff <commit> <commit>'],
  levels: ['1.5'],
  related: ['staging', 'three-areas', 'undo'],
  examples: {
    worktree: {
      files: { 'menu.txt': 'Monday: lobio\n' },
      setup: SETUP,
      commands: ['git diff'],
    },
    staged: {
      files: { 'menu.txt': 'Monday: lobio\n' },
      setup: SETUP,
      commands: ['git add menu.txt', 'git diff', 'git diff --staged'],
    },
    commits: {
      files: { 'menu.txt': 'Monday: lobio\n' },
      setup: [...SETUP, 'git commit -am "Add kharcho"'],
      commands: ['git diff HEAD~1 HEAD'],
    },
  },
  text: {
    en: {
      title: 'Seeing changes',
      summary:
        'git diff shows exactly which lines changed: what you removed in red, what you added in green. Use it before you stage and before you commit.',
      body: [
        { type: 'h', text: 'What it is' },
        {
          type: 'p',
          text: '[git status](three-areas) tells you which files changed. `git diff` tells you **how** they changed, line by line. It never changes anything, so run it as often as you like.',
        },
        { type: 'h', text: 'Reading a diff' },
        {
          type: 'example',
          example: 'worktree',
          caption: 'One line was added at the end of menu.txt.',
        },
        {
          type: 'list',
          items: [
            '`diff --git a/menu.txt b/menu.txt`: the file being compared. `a` is the old version, `b` the new one.',
            '`--- a/...` and `+++ b/...`: which side is old and which is new.',
            "`@@ -1 +1,2 @@`: where the change is. The old file's line 1, and the new file's lines 1 to 2.",
            'Lines starting with `+` (green) were added; lines starting with `-` (red) were removed; lines with a space are unchanged context.',
          ],
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Git has no "changed line". A changed line shows as the old line removed (`-`) and the new line added (`+`).',
        },
        { type: 'h', text: 'Which two things are compared?' },
        {
          type: 'p',
          text: 'Each form of `git diff` compares two versions:',
        },
        {
          type: 'table',
          head: ['Command', 'Compares', 'Shows'],
          rows: [
            ['`git diff`', 'Staging area and working directory', 'Changes you have not staged yet'],
            [
              '`git diff --staged`',
              'Last commit and staging area',
              'What the next commit will contain',
            ],
            [
              '`git diff HEAD`',
              'Last commit and working directory',
              'Every change since the last commit',
            ],
            ['`git diff <a> <b>`', 'Two commits', 'What changed between them'],
          ],
        },
        {
          type: 'example',
          example: 'staged',
          caption:
            'After git add, plain git diff is empty: the change moved to the staging area, so --staged shows it.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Add file names at the end to look at only those files: `git diff menu.txt`.',
        },
        { type: 'h', text: 'Between two commits' },
        {
          type: 'p',
          text: 'Give two commits, by hash or by name like `HEAD~1` (see [HEAD](head)), to see what changed from the first to the second.',
        },
        { type: 'example', example: 'commits', caption: 'What the latest commit changed.' },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: '"git diff shows nothing, but I changed the file!" The change is probably staged already. Try `git diff --staged`.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'New, untracked files do not appear in `git diff`: Git has nothing to compare them with yet. Stage them and use `--staged`.',
        },
      ],
    },
    ka: {
      title: 'ცვლილებების ნახვა',
      summary:
        'git diff ზუსტად გიჩვენებს, რომელი ხაზები შეიცვალა: წაშლილს წითლად, დამატებულს მწვანედ. გამოიყენე მომზადებამდე და კომიტამდე.',
      body: [
        { type: 'h', text: 'რა არის' },
        {
          type: 'p',
          text: '[git status](three-areas) გეუბნება, რომელი ფაილები შეიცვალა. `git diff` გეუბნება, **როგორ** შეიცვალა, ხაზ-ხაზ. ის არაფერს ცვლის, ამიტომ რამდენჯერაც გინდა, იმდენჯერ გაუშვი.',
        },
        { type: 'h', text: 'როგორ წავიკითხოთ განსხვავება (diff)' },
        {
          type: 'example',
          example: 'worktree',
          caption: 'menu.txt-ს ბოლოში ერთი ხაზი დაემატა.',
        },
        {
          type: 'list',
          items: [
            '`diff --git a/menu.txt b/menu.txt`: ფაილი, რომელსაც ადარებს. `a` ძველი ვერსიაა, `b` ახალი.',
            '`--- a/...` და `+++ b/...`: რომელი მხარეა ძველი და რომელი ახალი.',
            '`@@ -1 +1,2 @@`: სად არის ცვლილება. ძველი ფაილის პირველი ხაზი და ახალი ფაილის პირველიდან მეორე ხაზამდე.',
            '`+`-ით დაწყებული ხაზები (მწვანე) დაემატა; `-`-ით დაწყებული (წითელი) წაიშალა; ჰარით დაწყებული უცვლელი კონტექსტია.',
          ],
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Git-ში „შეცვლილი ხაზი“ არ არსებობს. შეცვლილი ხაზი ჩანს როგორც წაშლილი ძველი ხაზი (`-`) და დამატებული ახალი (`+`).',
        },
        { type: 'h', text: 'რას ადარებს?' },
        {
          type: 'p',
          text: '`git diff`-ის ყოველი ფორმა ორ ვერსიას ადარებს:',
        },
        {
          type: 'table',
          head: ['ბრძანება', 'ადარებს', 'აჩვენებს'],
          rows: [
            [
              '`git diff`',
              'მოსამზადებელ არეს და სამუშაო საქაღალდეს',
              'ცვლილებებს, რომლებიც ჯერ არ მოგიმზადებია',
            ],
            [
              '`git diff --staged`',
              'ბოლო კომიტს და მოსამზადებელ არეს',
              'რას შეიცავს შემდეგი კომიტი',
            ],
            [
              '`git diff HEAD`',
              'ბოლო კომიტს და სამუშაო საქაღალდეს',
              'ყველა ცვლილებას ბოლო კომიტის შემდეგ',
            ],
            ['`git diff <a> <b>`', 'ორ კომიტს', 'რა შეიცვალა მათ შორის'],
          ],
        },
        {
          type: 'example',
          example: 'staged',
          caption:
            'git add-ის შემდეგ უბრალო git diff ცარიელია: ცვლილება მოსამზადებელ არეში გადავიდა, ამიტომ მას --staged აჩვენებს.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'ბოლოში ფაილების სახელები დაამატე, თუ მხოლოდ მათი ნახვა გინდა: `git diff menu.txt`.',
        },
        { type: 'h', text: 'ორ კომიტს შორის' },
        {
          type: 'p',
          text: 'მიუთითე ორი კომიტი, ჰეშით (hash) ან ისეთი სახელით, როგორიცაა `HEAD~1` (იხილე [HEAD](head)), და ნახავ, რა შეიცვალა პირველიდან მეორემდე.',
        },
        { type: 'example', example: 'commits', caption: 'რა შეცვალა ბოლო კომიტმა.' },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: '„git diff არაფერს აჩვენებს, მე კი ფაილი შევცვალე!“ ცვლილება, სავარაუდოდ, უკვე მომზადებულია. სცადე `git diff --staged`.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ახალი, Git-ისთვის უცნობი ფაილები `git diff`-ში არ ჩანს: Git-ს ჯერ შესადარებელი არაფერი აქვს. მოამზადე ისინი და გამოიყენე `--staged`.',
        },
      ],
    },
  },
};
