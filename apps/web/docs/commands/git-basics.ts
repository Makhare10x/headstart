import type { CommandDoc } from '../types';

const RECIPE = { 'recipe.txt': 'Khachapuri\n' };
const COMMITTED = ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'];

export const git: CommandDoc = {
  slug: 'git',
  name: 'git',
  group: 'git',
  forms: [
    {
      syntax: 'git <command> [<options>]',
      text: {
        en: 'Run a Git command, like `git status`.',
        ka: 'Git-ის ბრძანებას უშვებს, მაგალითად, `git status`-ს.',
      },
    },
    {
      syntax: 'git help',
      text: {
        en: 'List the Git commands HEADstart supports.',
        ka: 'ჩამოთვლის Git-ის ბრძანებებს, რომლებსაც HEADstart უჭერს მხარს.',
      },
    },
    {
      syntax: 'git --version',
      text: { en: 'Print the Git version.', ka: 'Git-ის ვერსიას ბეჭდავს.' },
    },
  ],
  options: [
    {
      flag: '--help',
      text: { en: 'The same as `git help`.', ka: 'იგივეა, რაც `git help`.' },
    },
    {
      flag: '--version',
      text: { en: 'Print the version.', ka: 'ვერსიას ბეჭდავს.' },
    },
  ],
  concepts: ['terminal', 'repository'],
  examples: {
    help: { commands: ['git --version', 'git help'] },
    later: { commands: [{ cmd: 'git push', fails: true }] },
  },
  text: {
    en: {
      summary:
        'The program behind every Git command. On its own it shows which commands you can use.',
      body: [
        {
          type: 'example',
          example: 'help',
          caption: 'The version, and the commands HEADstart runs today.',
        },
        {
          type: 'p',
          text: 'Real Git has many more commands. When you type one HEADstart does not support yet, it tells you so instead of pretending.',
        },
        { type: 'example', example: 'later', caption: 'git push arrives in a later level.' },
      ],
    },
    ka: {
      summary:
        'პროგრამა, რომელიც Git-ის ყველა ბრძანების უკან დგას. თუ მას მარტო აკრეფ, გიჩვენებს, რომელი ბრძანებების გამოყენება შეგიძლია.',
      body: [
        {
          type: 'example',
          example: 'help',
          caption: 'ვერსია და ბრძანებები, რომლებსაც HEADstart დღეს ასრულებს.',
        },
        {
          type: 'p',
          text: 'ნამდვილ Git-ს ბევრად მეტი ბრძანება აქვს. თუ ისეთს აკრეფ, რომელსაც HEADstart ჯერ არ უჭერს მხარს, ის ამას პირდაპირ გეტყვის და თავს არ მოიკატუნებს.',
        },
        { type: 'example', example: 'later', caption: 'git push შემდეგ დონეებში გამოჩნდება.' },
      ],
    },
  },
};

export const gitInit: CommandDoc = {
  slug: 'git-init',
  name: 'git init',
  group: 'git',
  forms: [
    {
      syntax: 'git init',
      text: {
        en: 'Turn the current folder into a repository.',
        ka: 'მიმდინარე საქაღალდეს რეპოზიტორად აქცევს.',
      },
    },
  ],
  options: [
    {
      flag: '-b <name>, --initial-branch=<name>',
      text: {
        en: 'Name the first branch (the default is `main`).',
        ka: 'პირველ ბრანჩს სახელს არქმევს (ნაგულისხმევად `main`).',
      },
    },
    {
      flag: '-q, --quiet',
      text: { en: 'Print nothing on success.', ka: 'წარმატებისას არაფერს ბეჭდავს.' },
    },
  ],
  concepts: ['repository'],
  examples: {
    basic: { files: RECIPE, commands: ['git init', 'ls -a'] },
    branch: { files: RECIPE, commands: ['git init -b trunk', 'git status'] },
  },
  text: {
    en: {
      summary: 'Creates a new, empty repository in the current folder.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'The hidden .git folder is where Git keeps the history.',
        },
        { type: 'example', example: 'branch', caption: 'Starting with a different branch name.' },
        {
          type: 'note',
          tone: 'tip',
          text: 'Running it again in the same folder is safe: Git keeps the existing history.',
        },
      ],
    },
    ka: {
      summary: 'მიმდინარე საქაღალდეში ახალ, ცარიელ რეპოზიტორს ქმნის.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'დამალულ .git საქაღალდეში Git ისტორიას ინახავს.',
        },
        { type: 'example', example: 'branch', caption: 'სხვა სახელის ბრანჩით დაწყება.' },
        {
          type: 'note',
          tone: 'tip',
          text: 'იმავე საქაღალდეში ხელახლა გაშვება უსაფრთხოა: Git არსებულ ისტორიას ინარჩუნებს.',
        },
      ],
    },
  },
};

export const gitStatus: CommandDoc = {
  slug: 'git-status',
  name: 'git status',
  group: 'git',
  forms: [
    {
      syntax: 'git status',
      text: {
        en: 'Show the branch you are on and every changed file, grouped by area.',
        ka: 'გიჩვენებს, რომელ ბრანჩზე ხარ და ყველა შეცვლილ ფაილს, არეების მიხედვით დაჯგუფებულს.',
      },
    },
  ],
  options: [
    {
      flag: '-s, --short',
      text: {
        en: 'One line per file: two status letters, then the path.',
        ka: 'თითო ფაილზე ერთი ხაზი: სტატუსის ორი ასო და მერე ფაილის გზა.',
      },
    },
    {
      flag: '--long',
      text: { en: 'The full format (the default).', ka: 'სრული ფორმატი (ნაგულისხმევი).' },
    },
  ],
  concepts: ['three-areas', 'staging'],
  examples: {
    long: {
      files: RECIPE,
      setup: [...COMMITTED, 'echo "- cheese" >> recipe.txt', 'echo "Tomato" > sauce.txt'],
      commands: ['git status'],
    },
    short: {
      files: RECIPE,
      setup: [
        ...COMMITTED,
        'echo "- cheese" >> recipe.txt',
        'echo "Tomato" > sauce.txt',
        'echo "1234" > notes.txt',
        'git add sauce.txt',
      ],
      commands: ['git status -s'],
    },
  },
  text: {
    en: {
      summary:
        'Shows where every change is: not staged, staged, or not tracked at all. It never changes anything.',
      body: [
        { type: 'example', example: 'long', caption: 'One edited file and one new file.' },
        {
          type: 'table',
          head: ['Short code', 'Meaning'],
          rows: [
            ['`??`', 'Untracked: a new file Git has never saved'],
            ['`A `', 'New file, staged'],
            ['`M `', 'Modified, staged'],
            ['` M`', 'Modified, not staged'],
            ['`MM`', 'Staged, then modified again'],
            ['`D ` / ` D`', 'Deleted: staged / not staged'],
          ],
        },
        {
          type: 'example',
          example: 'short',
          caption: 'The same kind of picture, one line per file.',
        },
      ],
    },
    ka: {
      summary:
        'გიჩვენებს, სად არის ყოველი ცვლილება: მოუმზადებელი, მომზადებული თუ საერთოდ უცნობი. ის არაფერს ცვლის.',
      body: [
        { type: 'example', example: 'long', caption: 'ერთი შესწორებული და ერთი ახალი ფაილი.' },
        {
          type: 'table',
          head: ['მოკლე კოდი', 'მნიშვნელობა'],
          rows: [
            ['`??`', 'უცნობი: ახალი ფაილი, რომელიც Git-ს არასოდეს შეუნახავს'],
            ['`A `', 'ახალი ფაილი, მომზადებული'],
            ['`M `', 'შეცვლილი, მომზადებული'],
            ['` M`', 'შეცვლილი, მოუმზადებელი'],
            ['`MM`', 'მომზადებული და მერე ისევ შეცვლილი'],
            ['`D ` / ` D`', 'წაშლილი: მომზადებული / მოუმზადებელი'],
          ],
        },
        { type: 'example', example: 'short', caption: 'იგივე სურათი, თითო ფაილზე ერთი ხაზით.' },
      ],
    },
  },
};

export const gitAdd: CommandDoc = {
  slug: 'git-add',
  name: 'git add',
  group: 'git',
  forms: [
    {
      syntax: 'git add <file>...',
      text: {
        en: 'Stage these files, as they are right now.',
        ka: 'ამ ფაილებს ამზადებს ისე, როგორიც ისინი ახლაა.',
      },
    },
    {
      syntax: 'git add .',
      text: {
        en: 'Stage every change in this folder and below it.',
        ka: 'ამზადებს ყველა ცვლილებას ამ საქაღალდესა და მის ქვესაქაღალდეებში.',
      },
    },
    {
      syntax: 'git add <folder>',
      text: {
        en: 'Stage every change inside a folder.',
        ka: 'ამზადებს საქაღალდის შიგნით ყველა ცვლილებას.',
      },
    },
  ],
  options: [
    {
      flag: '-A, --all',
      text: {
        en: 'Stage every change in the whole repository, deletions included.',
        ka: 'ამზადებს მთელი რეპოზიტორის ყველა ცვლილებას, წაშლების ჩათვლით.',
      },
    },
  ],
  concepts: ['staging', 'three-areas'],
  examples: {
    files: {
      files: { ...RECIPE, 'menu.txt': 'Monday: lobio\n', 'notes.txt': 'todo\n' },
      setup: ['git init'],
      commands: ['git add recipe.txt menu.txt', 'git status -s'],
    },
    deleted: {
      files: RECIPE,
      setup: [...COMMITTED, 'rm recipe.txt'],
      commands: ['git status -s', 'git add -A', 'git status -s'],
    },
  },
  text: {
    en: {
      summary: 'Puts changes in the staging area, so the next commit includes them.',
      body: [
        { type: 'example', example: 'files', caption: 'Two files staged, notes.txt left out.' },
        {
          type: 'example',
          example: 'deleted',
          caption: 'Deleting a file is a change too: staging it records the deletion.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Edits made after `git add` are not staged. Run `git add` again before you commit.',
        },
      ],
    },
    ka: {
      summary: 'ცვლილებებს მოსამზადებელ არეში დებს, რომ შემდეგმა კომიტმა ისინი შეიცავდეს.',
      body: [
        {
          type: 'example',
          example: 'files',
          caption: 'ორი ფაილი მომზადდა, notes.txt გარეთ დარჩა.',
        },
        {
          type: 'example',
          example: 'deleted',
          caption: 'ფაილის წაშლაც ცვლილებაა: მისი მომზადება წაშლას აფიქსირებს.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`git add`-ის შემდეგ გაკეთებული შესწორებები მომზადებული არ არის. კომიტამდე `git add` ხელახლა გაუშვი.',
        },
      ],
    },
  },
};

export const gitCommit: CommandDoc = {
  slug: 'git-commit',
  name: 'git commit',
  group: 'git',
  forms: [
    {
      syntax: 'git commit -m "<message>"',
      text: {
        en: 'Save everything staged as a new commit.',
        ka: 'ყველაფერს, რაც მომზადებულია, ახალ კომიტად ინახავს.',
      },
    },
    {
      syntax: 'git commit -am "<message>"',
      text: {
        en: 'Stage changes to tracked files, then commit.',
        ka: 'თვალყურდევნებულ ფაილებში ცვლილებებს ამზადებს და მერე აკომიტებს.',
      },
    },
    {
      syntax: 'git commit --amend -m "<message>"',
      text: {
        en: 'Replace the latest commit with a new one.',
        ka: 'ბოლო კომიტს ახლით ცვლის.',
      },
    },
  ],
  options: [
    {
      flag: '-m <message>, --message=<message>',
      text: {
        en: 'The commit message. Give `-m` twice for a title and a body.',
        ka: 'კომიტის მესიჯი. სათაურისა და ტექსტისთვის `-m` ორჯერ მიუთითე.',
      },
    },
    {
      flag: '-a, --all',
      text: {
        en: 'Stage changes to tracked files first. New files are skipped.',
        ka: 'ჯერ თვალყურდევნებულ ფაილებში ცვლილებებს ამზადებს. ახალ ფაილებს გამოტოვებს.',
      },
    },
    {
      flag: '--amend',
      text: {
        en: 'Replace the latest commit: new message, plus anything staged.',
        ka: 'ბოლო კომიტს ცვლის: ახალი მესიჯით და ყველაფრით, რაც მომზადებულია.',
      },
    },
    {
      flag: '--no-edit',
      text: {
        en: 'With `--amend`: keep the old message.',
        ka: '`--amend`-თან ერთად: ძველ მესიჯს ინარჩუნებს.',
      },
    },
    {
      flag: '--allow-empty',
      text: {
        en: 'Make a commit even when nothing changed.',
        ka: 'კომიტს ქმნის მაშინაც, როცა არაფერი შეცვლილა.',
      },
    },
    {
      flag: '-q, --quiet',
      text: { en: 'Print nothing on success.', ka: 'წარმატებისას არაფერს ბეჭდავს.' },
    },
  ],
  concepts: ['commits', 'staging'],
  examples: {
    basic: {
      files: RECIPE,
      setup: ['git init', 'git add recipe.txt'],
      commands: ['git commit -m "Add recipe"'],
    },
    body: {
      files: RECIPE,
      setup: ['git init', 'git add recipe.txt'],
      commands: [
        'git commit -m "Add recipe" -m "Grandma\'s version, with extra cheese."',
        'git log',
      ],
    },
    amend: {
      files: RECIPE,
      setup: [...COMMITTED, 'echo "- cheese" >> recipe.txt', 'git commit -am "Add cheese"'],
      commands: [
        'echo "- egg" >> recipe.txt',
        'git add recipe.txt',
        'git commit --amend --no-edit',
        'git log --oneline',
      ],
    },
  },
  text: {
    en: {
      summary: 'Saves the staged changes as a new snapshot in the history, with a message.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'The first commit of a repository is a root commit.',
        },
        {
          type: 'example',
          example: 'body',
          caption: 'Two -m flags: a short title, then a longer explanation.',
        },
        {
          type: 'example',
          example: 'amend',
          caption: 'Forgot the egg: add it to the last commit and keep its message.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'HEADstart has no text editor, so `git commit` without `-m` stops with a hint.',
        },
      ],
    },
    ka: {
      summary: 'მომზადებულ ცვლილებებს ისტორიაში ახალ ანაბეჭდად (snapshot) ინახავს, მესიჯით.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'რეპოზიტორის პირველი კომიტი root-commit-ია.',
        },
        {
          type: 'example',
          example: 'body',
          caption: 'ორი -m: მოკლე სათაური და მერე უფრო გრძელი ახსნა.',
        },
        {
          type: 'example',
          example: 'amend',
          caption: 'კვერცხი დაგავიწყდა: დაამატე ბოლო კომიტს და მესიჯი შეინარჩუნე.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'HEADstart-ს ტექსტური რედაქტორი არ აქვს, ამიტომ `git commit` `-m`-ის გარეშე მინიშნებით ჩერდება.',
        },
      ],
    },
  },
};

export const gitLog: CommandDoc = {
  slug: 'git-log',
  name: 'git log',
  group: 'git',
  forms: [
    {
      syntax: 'git log',
      text: {
        en: 'List the commits that lead to where you are, newest first.',
        ka: 'ჩამოთვლის კომიტებს, რომლებმაც აქამდე მოგიყვანა, უახლესიდან დაწყებული.',
      },
    },
  ],
  options: [
    {
      flag: '--oneline',
      text: {
        en: 'One line per commit: short hash and title.',
        ka: 'თითო კომიტზე ერთი ხაზი: მოკლე ჰეში (hash) და სათაური.',
      },
    },
    {
      flag: '--graph',
      text: {
        en: 'Draw lines showing how branches split.',
        ka: 'ხაზებს ხატავს, რომლებიც ბრანჩების გაყოფას აჩვენებს.',
      },
    },
    {
      flag: '--all',
      text: { en: 'Show commits from every branch.', ka: 'ყველა ბრანჩის კომიტებს აჩვენებს.' },
    },
    {
      flag: '-n <number>, -<number>, --max-count=<number>',
      text: { en: 'Show only the newest commits.', ka: 'მხოლოდ უახლეს კომიტებს აჩვენებს.' },
    },
    {
      flag: '--decorate',
      text: {
        en: 'Show branch names next to commits (always on here).',
        ka: 'კომიტების გვერდით ბრანჩების სახელებს აჩვენებს (აქ ყოველთვის ჩართულია).',
      },
    },
  ],
  concepts: ['history', 'branches', 'head'],
  examples: {
    oneline: {
      files: RECIPE,
      setup: [
        ...COMMITTED,
        'echo "- cheese" >> recipe.txt',
        'git commit -am "Add cheese"',
        'echo "- egg" >> recipe.txt',
        'git commit -am "Add egg"',
      ],
      commands: ['git log --oneline', 'git log --oneline -2'],
    },
    graph: {
      files: RECIPE,
      setup: [
        ...COMMITTED,
        'git switch -c sauce',
        'echo "Tomato" > sauce.txt',
        'git add sauce.txt',
        'git commit -m "Add sauce"',
        'git switch main',
        'echo "- cheese" >> recipe.txt',
        'git commit -am "Add cheese"',
      ],
      commands: ['git log --oneline --graph --all'],
    },
  },
  text: {
    en: {
      summary: 'Shows the history: every commit with its hash, author, date and message.',
      body: [
        {
          type: 'example',
          example: 'oneline',
          caption: 'The whole history, then only the newest two.',
        },
        { type: 'example', example: 'graph', caption: 'Every branch, drawn as a graph.' },
      ],
    },
    ka: {
      summary:
        'ისტორიას გიჩვენებს: ყოველ კომიტს თავისი ჰეშით (hash), ავტორით, თარიღითა და მესიჯით.',
      body: [
        { type: 'example', example: 'oneline', caption: 'მთელი ისტორია, მერე მხოლოდ ბოლო ორი.' },
        { type: 'example', example: 'graph', caption: 'ყველა ბრანჩი, გრაფად დახატული.' },
      ],
    },
  },
};

export const gitDiff: CommandDoc = {
  slug: 'git-diff',
  name: 'git diff',
  group: 'git',
  forms: [
    {
      syntax: 'git diff',
      text: {
        en: 'Changes you have not staged yet.',
        ka: 'ცვლილებები, რომლებიც ჯერ არ მოგიმზადებია.',
      },
    },
    {
      syntax: 'git diff --staged',
      text: { en: 'What the next commit will contain.', ka: 'რას შეიცავს შემდეგი კომიტი.' },
    },
    {
      syntax: 'git diff <commit>',
      text: {
        en: 'Your files compared with a commit, like `HEAD`.',
        ka: 'შენი ფაილები კომიტთან შედარებით, მაგალითად, `HEAD`-თან.',
      },
    },
    {
      syntax: 'git diff <commit> <commit>',
      text: { en: 'What changed between two commits.', ka: 'რა შეიცვალა ორ კომიტს შორის.' },
    },
    {
      syntax: 'git diff [...] -- <file>...',
      text: {
        en: 'Any of the above, for these files only.',
        ka: 'ნებისმიერი ზემოთ ჩამოთვლილი ფორმა, მხოლოდ ამ ფაილებისთვის.',
      },
    },
  ],
  options: [
    {
      flag: '--staged, --cached',
      text: {
        en: 'Compare the staging area with the last commit.',
        ka: 'მოსამზადებელ არეს ბოლო კომიტს ადარებს.',
      },
    },
    {
      flag: '--',
      text: {
        en: 'Everything after it is a file name, not a commit.',
        ka: 'ყველაფერი მის შემდეგ ფაილის სახელია და არა კომიტი.',
      },
    },
  ],
  concepts: ['diff', 'three-areas'],
  examples: {
    paths: {
      files: { ...RECIPE, 'menu.txt': 'Monday: lobio\n' },
      setup: [
        'git init',
        'git add .',
        'git commit -m "Start"',
        'echo "- cheese" >> recipe.txt',
        'echo "Tuesday: kharcho" >> menu.txt',
      ],
      commands: ['git diff -- menu.txt'],
    },
    head: {
      files: RECIPE,
      setup: [
        ...COMMITTED,
        'echo "- cheese" >> recipe.txt',
        'git add recipe.txt',
        'echo "- egg" >> recipe.txt',
      ],
      commands: ['git diff HEAD'],
    },
  },
  text: {
    en: {
      summary:
        'Shows changes line by line: removed lines in red with `-`, added lines in green with `+`.',
      body: [
        {
          type: 'example',
          example: 'paths',
          caption: 'Two files changed, but only menu.txt is shown.',
        },
        {
          type: 'example',
          example: 'head',
          caption: 'git diff HEAD shows staged and unstaged changes together.',
        },
      ],
    },
    ka: {
      summary: 'ცვლილებებს ხაზ-ხაზ გიჩვენებს: წაშლილს წითლად, `-`-ით, დამატებულს მწვანედ, `+`-ით.',
      body: [
        {
          type: 'example',
          example: 'paths',
          caption: 'ორი ფაილი შეიცვალა, მაგრამ მხოლოდ menu.txt ჩანს.',
        },
        {
          type: 'example',
          example: 'head',
          caption: 'git diff HEAD მომზადებულ და მოუმზადებელ ცვლილებებს ერთად აჩვენებს.',
        },
      ],
    },
  },
};

export const gitRestore: CommandDoc = {
  slug: 'git-restore',
  name: 'git restore',
  group: 'git',
  forms: [
    {
      syntax: 'git restore <file>...',
      text: {
        en: 'Throw away unstaged edits to these files.',
        ka: 'ამ ფაილებში მოუმზადებელ შესწორებებს გადაყრის.',
      },
    },
    {
      syntax: 'git restore .',
      text: {
        en: 'Throw away every unstaged edit in the project.',
        ka: 'პროექტში ყველა მოუმზადებელ შესწორებას გადაყრის.',
      },
    },
    {
      syntax: 'git restore --staged <file>...',
      text: {
        en: 'Unstage these files; your edits stay.',
        ka: 'ამ ფაილების მომზადებას აუქმებს; შესწორებები რჩება.',
      },
    },
    {
      syntax: 'git restore --source=<commit> <file>...',
      text: {
        en: 'Bring back the files as they were in a commit.',
        ka: 'აბრუნებს ფაილებს ისე, როგორიც კომიტში იყო.',
      },
    },
  ],
  options: [
    {
      flag: '-S, --staged',
      text: { en: 'Restore the staging area.', ka: 'მოსამზადებელ არეს აღადგენს.' },
    },
    {
      flag: '-W, --worktree',
      text: {
        en: 'Restore the working directory (the default). Use with `--staged` to do both.',
        ka: 'სამუშაო საქაღალდეს აღადგენს (ნაგულისხმევი). ორივესთვის `--staged`-თან ერთად გამოიყენე.',
      },
    },
    {
      flag: '-s <commit>, --source=<commit>',
      text: {
        en: 'Copy from this commit instead of the staging area.',
        ka: 'მოსამზადებელი არის ნაცვლად ამ კომიტიდან აკოპირებს.',
      },
    },
    {
      flag: '-q, --quiet',
      text: { en: 'Print nothing on success.', ka: 'წარმატებისას არაფერს ბეჭდავს.' },
    },
  ],
  concepts: ['undo', 'three-areas'],
  examples: {
    both: {
      files: RECIPE,
      setup: [...COMMITTED, 'echo "- ketchup" >> recipe.txt', 'git add recipe.txt'],
      commands: ['git status -s', 'git restore --staged --worktree recipe.txt', 'git status -s'],
    },
  },
  text: {
    en: {
      summary: 'Puts files back: from the staging area, or from a commit.',
      body: [
        {
          type: 'example',
          example: 'both',
          caption: 'Unstage and throw away in one step: the ketchup is gone everywhere.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Without `--staged`, restored edits are lost for good. Check with `git diff` first.',
        },
      ],
    },
    ka: {
      summary: 'ფაილებს აბრუნებს: მოსამზადებელი არიდან ან კომიტიდან.',
      body: [
        {
          type: 'example',
          example: 'both',
          caption: 'მომზადების გაუქმება და გადაყრა ერთი ნაბიჯით: კეტჩუპი ყველგან გაქრა.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`--staged`-ის გარეშე აღდგენილი შესწორებები სამუდამოდ იკარგება. ჯერ `git diff`-ით შეამოწმე.',
        },
      ],
    },
  },
};

export const gitRm: CommandDoc = {
  slug: 'git-rm',
  name: 'git rm',
  group: 'git',
  forms: [
    {
      syntax: 'git rm <file>...',
      text: {
        en: 'Delete files and stage the deletion in one step.',
        ka: 'ფაილებს შლის და წაშლას ერთი ნაბიჯით ამზადებს.',
      },
    },
    {
      syntax: 'git rm --cached <file>...',
      text: {
        en: 'Stop tracking files but keep them in your folder.',
        ka: 'Git ფაილებს აღარ დააკვირდება, მაგრამ ისინი საქაღალდეში დარჩება.',
      },
    },
    {
      syntax: 'git rm -r <folder>',
      text: {
        en: 'Delete a folder and every tracked file in it.',
        ka: 'შლის საქაღალდეს და მასში ყველა ფაილს, რომელსაც Git აკვირდება.',
      },
    },
  ],
  options: [
    {
      flag: '--cached',
      text: {
        en: 'Remove from the staging area only; the working copy stays.',
        ka: 'შლის მხოლოდ მოსამზადებელი არიდან; ფაილი სამუშაო საქაღალდეში რჩება.',
      },
    },
    {
      flag: '-r',
      text: { en: 'Remove folders with their contents.', ka: 'საქაღალდეებს შიგთავსიანად შლის.' },
    },
    {
      flag: '-f, --force',
      text: {
        en: 'Remove even when the file has changes that are not committed. Those changes are lost.',
        ka: 'შლის მაშინაც, როცა ფაილში დაუკომიტებელი ცვლილებებია. ეს ცვლილებები იკარგება.',
      },
    },
    {
      flag: '-n, --dry-run',
      text: {
        en: 'Show what would be removed, without removing anything.',
        ka: 'აჩვენებს, რა წაიშლებოდა, ისე, რომ არაფერს შლის.',
      },
    },
    {
      flag: '-q, --quiet',
      text: { en: 'Do not list the removed files.', ka: 'წაშლილ ფაილებს არ ჩამოთვლის.' },
    },
    {
      flag: '--ignore-unmatch',
      text: {
        en: 'No error when a name matches no tracked file.',
        ka: 'შეცდომას არ აჩვენებს, როცა სახელს არც ერთი ფაილი არ ემთხვევა.',
      },
    },
  ],
  concepts: ['staging', 'three-areas'],
  examples: {
    remove: {
      files: { ...RECIPE, 'old-menu.txt': 'Monday: lobio\n' },
      setup: ['git init', 'git add .', 'git commit -m "Start"'],
      commands: ['git rm old-menu.txt', 'git status -s', 'ls'],
    },
    cached: {
      files: { ...RECIPE, 'secret.txt': 'password: 1234\n' },
      setup: ['git init', 'git add .', 'git commit -m "Start"'],
      commands: ['git rm --cached secret.txt', 'git status -s'],
    },
    refused: {
      files: RECIPE,
      setup: [...COMMITTED, 'echo "- cheese" >> recipe.txt'],
      commands: [{ cmd: 'git rm recipe.txt', fails: true }],
    },
  },
  text: {
    en: {
      summary:
        'Deletes tracked files and stages the deletion, so the next commit removes them from the project.',
      body: [
        {
          type: 'example',
          example: 'remove',
          caption: 'The file is gone from the folder, and its deletion is already staged.',
        },
        {
          type: 'p',
          text: 'Plain `rm` only deletes the file; you still need `git add` to stage the deletion. `git rm` does both.',
        },
        {
          type: 'example',
          example: 'cached',
          caption:
            'With --cached the file stays on disk but leaves the repository: it shows as deleted and untracked.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Git refuses to remove a file with changes that are in no commit. Commit them first, or use `--cached` to keep the file.',
        },
        { type: 'example', example: 'refused', caption: 'The cheese edit would be lost.' },
      ],
    },
    ka: {
      summary:
        'შლის ფაილებს, რომლებსაც Git აკვირდება, და წაშლას ამზადებს, რომ შემდეგმა კომიტმა ისინი პროექტიდან ამოიღოს.',
      body: [
        {
          type: 'example',
          example: 'remove',
          caption: 'ფაილი საქაღალდიდან გაქრა, მისი წაშლა კი უკვე მომზადებულია.',
        },
        {
          type: 'p',
          text: 'ჩვეულებრივი `rm` მხოლოდ შლის ფაილს; წაშლის მოსამზადებლად `git add` მაინც დაგჭირდება. `git rm` ორივეს აკეთებს.',
        },
        {
          type: 'example',
          example: 'cached',
          caption:
            '--cached-ით ფაილი დისკზე რჩება, მაგრამ რეპოზიტორიდან გადის: ის წაშლილად და უცნობად ჩანს.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Git უარს ამბობს ფაილის წაშლაზე, თუ მასში ისეთი ცვლილებებია, რომლებიც არც ერთ კომიტში არ არის. ჯერ დააკომიტე ან ფაილის შესანარჩუნებლად `--cached` გამოიყენე.',
        },
        { type: 'example', example: 'refused', caption: 'ყველის დამატება დაიკარგებოდა.' },
      ],
    },
  },
};

export const gitMv: CommandDoc = {
  slug: 'git-mv',
  name: 'git mv',
  group: 'git',
  forms: [
    {
      syntax: 'git mv <file> <new-name>',
      text: {
        en: 'Rename a file and stage the rename.',
        ka: 'ფაილს სახელს გადაარქმევს და ამ ცვლილებას ამზადებს.',
      },
    },
    {
      syntax: 'git mv <file>... <folder>',
      text: {
        en: 'Move files into an existing folder.',
        ka: 'ფაილებს არსებულ საქაღალდეში გადაიტანს.',
      },
    },
    {
      syntax: 'git mv <folder> <new-name>',
      text: {
        en: 'Rename a folder with everything in it.',
        ka: 'საქაღალდეს მთელი შიგთავსით გადაარქმევს სახელს.',
      },
    },
  ],
  options: [
    {
      flag: '-f, --force',
      text: {
        en: 'Replace a file that already has the new name.',
        ka: 'ჩაანაცვლებს ფაილს, რომელსაც უკვე ეს ახალი სახელი აქვს.',
      },
    },
    {
      flag: '-n, --dry-run',
      text: {
        en: 'Show what would move, without moving anything.',
        ka: 'აჩვენებს, რა გადავიდოდა, ისე, რომ არაფერს გადაიტანს.',
      },
    },
    {
      flag: '-v, --verbose',
      text: { en: 'Print each move.', ka: 'ყოველ გადატანას ბეჭდავს.' },
    },
    {
      flag: '-k',
      text: {
        en: 'Skip files that cannot move instead of stopping.',
        ka: 'გაჩერების ნაცვლად გამოტოვებს ფაილებს, რომლებიც ვერ გადავა.',
      },
    },
  ],
  concepts: ['staging', 'commits'],
  examples: {
    rename: {
      files: RECIPE,
      setup: COMMITTED,
      commands: ['git mv recipe.txt khachapuri.txt', 'git status'],
    },
    folder: {
      files: { ...RECIPE, 'menu.txt': 'Monday: lobio\n', 'food/soup.txt': 'Kharcho\n' },
      setup: ['git init', 'git add .', 'git commit -m "Start"'],
      commands: ['git mv recipe.txt menu.txt food', 'git commit -m "Tidy up"'],
    },
  },
  text: {
    en: {
      summary:
        'Renames or moves tracked files and stages the change, so Git records it as a rename.',
      body: [
        {
          type: 'example',
          example: 'rename',
          caption: 'git status shows one rename, not a deleted file and a new one.',
        },
        {
          type: 'example',
          example: 'folder',
          caption: 'Two files moved into food/; the commit lists both renames.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Git does not store renames. It sees a file disappear and a very similar one appear, and calls that a rename. Renaming any other way and staging both sides gives the same result.',
        },
      ],
    },
    ka: {
      summary:
        'გადაარქმევს სახელს ან გადაიტანს ფაილებს, რომლებსაც Git აკვირდება, და ცვლილებას ამზადებს, რომ Git-მა ის გადარქმევად ჩაწეროს.',
      body: [
        {
          type: 'example',
          example: 'rename',
          caption: 'git status ერთ გადარქმევას აჩვენებს და არა წაშლილ და ახალ ფაილს.',
        },
        {
          type: 'example',
          example: 'folder',
          caption: 'ორი ფაილი food/-ში გადავიდა; კომიტი ორივე გადარქმევას ჩამოთვლის.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Git გადარქმევებს არ ინახავს. ის ხედავს, რომ ერთი ფაილი გაქრა და ძალიან მსგავსი გაჩნდა, და ამას გადარქმევას უწოდებს. თუ სახელს სხვა გზით შეცვლი და ორივე მხარეს მოამზადებ, შედეგი იგივე იქნება.',
        },
      ],
    },
  },
};
