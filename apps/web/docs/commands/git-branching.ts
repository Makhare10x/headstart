import type { CommandDoc } from '../types';

const RECIPE = { 'recipe.txt': 'Khachapuri\n' };
const COMMITTED = ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'];
const TWO_COMMITS = [...COMMITTED, 'echo "- cheese" >> recipe.txt', 'git commit -am "Add cheese"'];

export const gitBranch: CommandDoc = {
  slug: 'git-branch',
  name: 'git branch',
  group: 'git',
  forms: [
    {
      syntax: 'git branch',
      text: {
        en: 'List branches; the current one has a star.',
        ka: 'ბრანჩებს ჩამოთვლის; მიმდინარეს ვარსკვლავი აქვს.',
      },
    },
    {
      syntax: 'git branch <name>',
      text: {
        en: 'Create a branch where you are. You stay on your current branch.',
        ka: 'ბრანჩს იქ ქმნის, სადაც ხარ. შენ მიმდინარე ბრანჩზე რჩები.',
      },
    },
    {
      syntax: 'git branch <name> <commit>',
      text: { en: 'Create a branch at another commit.', ka: 'ბრანჩს სხვა კომიტზე ქმნის.' },
    },
    {
      syntax: 'git branch -d <name>',
      text: {
        en: 'Delete a branch whose work is safe elsewhere.',
        ka: 'შლის ბრანჩს, რომლის სამუშაოც სხვაგან დაცულია.',
      },
    },
  ],
  options: [
    {
      flag: '-l, --list',
      text: {
        en: 'List branches (the default with no name).',
        ka: 'ბრანჩებს ჩამოთვლის (ნაგულისხმევი, როცა სახელი არ არის).',
      },
    },
    {
      flag: '-d, --delete',
      text: {
        en: 'Delete a branch, but only if its commits are part of the current branch.',
        ka: 'ბრანჩს შლის, მაგრამ მხოლოდ მაშინ, თუ მისი კომიტები მიმდინარე ბრანჩის ნაწილია.',
      },
    },
    {
      flag: '-D',
      text: {
        en: 'Delete a branch even if its commits would be lost.',
        ka: 'ბრანჩს შლის მაშინაც, თუ მისი კომიტები დაიკარგება.',
      },
    },
    {
      flag: '-f, --force',
      text: {
        en: 'With `-d`: delete anyway, the same as `-D`.',
        ka: '`-d`-თან ერთად: მაინც შლის, ისევე როგორც `-D`.',
      },
    },
  ],
  concepts: ['branches', 'switching'],
  examples: {
    create: {
      files: RECIPE,
      setup: TWO_COMMITS,
      commands: [
        'git branch idea',
        'git branch old HEAD~1',
        'git branch',
        'git log --oneline --all',
      ],
    },
  },
  text: {
    en: {
      summary: 'Lists, creates and deletes branches. To move onto a branch, use git switch.',
      body: [
        {
          type: 'example',
          example: 'create',
          caption: 'idea is made where you are, old one commit back. You are still on main.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: '`git switch -c <name>` creates a branch and moves onto it in one step.',
        },
      ],
    },
    ka: {
      summary: 'ბრანჩებს ჩამოთვლის, ქმნის და შლის. ბრანჩზე გადასასვლელად git switch გამოიყენე.',
      body: [
        {
          type: 'example',
          example: 'create',
          caption: 'idea იქ შეიქმნა, სადაც ხარ, old ერთი კომიტით უკან. შენ ისევ main-ზე ხარ.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: '`git switch -c <name>` ბრანჩს ქმნის და ერთი ნაბიჯით მასზე გადაგიყვანს.',
        },
      ],
    },
  },
};

export const gitSwitch: CommandDoc = {
  slug: 'git-switch',
  name: 'git switch',
  group: 'git',
  forms: [
    {
      syntax: 'git switch <branch>',
      text: { en: 'Move onto a branch.', ka: 'ბრანჩზე გადაგიყვანს.' },
    },
    {
      syntax: 'git switch -c <branch>',
      text: { en: 'Create a branch and move onto it.', ka: 'ბრანჩს ქმნის და მასზე გადაგიყვანს.' },
    },
    {
      syntax: 'git switch -',
      text: { en: 'Go back to the previous branch.', ka: 'წინა ბრანჩზე გაბრუნებს.' },
    },
    {
      syntax: 'git switch --detach <commit>',
      text: {
        en: 'Visit a commit without a branch (detached HEAD).',
        ka: 'კომიტზე გადაგიყვანს ბრანჩის გარეშე (მოწყვეტილი HEAD).',
      },
    },
  ],
  options: [
    {
      flag: '-c <name>, --create <name>',
      text: { en: 'Create the branch first.', ka: 'ჯერ ბრანჩს ქმნის.' },
    },
    {
      flag: '-d, --detach',
      text: {
        en: 'Point HEAD straight at a commit.',
        ka: 'HEAD-ს პირდაპირ კომიტზე გადაიყვანს.',
      },
    },
  ],
  concepts: ['switching', 'branches', 'head'],
  examples: {
    back: {
      files: RECIPE,
      setup: COMMITTED,
      commands: ['git switch -c dessert', 'git switch -', 'git switch -'],
    },
    detach: {
      files: RECIPE,
      setup: TWO_COMMITS,
      commands: ['git switch --detach HEAD~1', 'git switch main'],
    },
  },
  text: {
    en: {
      summary: 'Moves you to another branch and updates your files to match it.',
      body: [
        {
          type: 'example',
          example: 'back',
          caption: 'git switch - jumps between the last two branches.',
        },
        { type: 'example', example: 'detach', caption: 'Visit an older commit, then come back.' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Git refuses to switch when uncommitted edits would be overwritten. Commit them, or throw them away with `git restore`.',
        },
      ],
    },
    ka: {
      summary: 'სხვა ბრანჩზე გადაგიყვანს და შენს ფაილებს მას უთანაბრებს.',
      body: [
        {
          type: 'example',
          example: 'back',
          caption: 'git switch - ბოლო ორ ბრანჩს შორის წინ და უკან გადაგიყვანს.',
        },
        { type: 'example', example: 'detach', caption: 'ძველ კომიტს ესტუმრე და მერე დაბრუნდი.' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Git გადართვაზე უარს ამბობს, თუ დაუკომიტებელი შესწორებები გადაიწერებოდა. დააკომიტე ისინი ან `git restore`-ით გადაყარე.',
        },
      ],
    },
  },
};

export const gitCheckout: CommandDoc = {
  slug: 'git-checkout',
  name: 'git checkout',
  group: 'git',
  forms: [
    {
      syntax: 'git checkout <branch>',
      text: {
        en: 'Move onto a branch, like `git switch`.',
        ka: 'ბრანჩზე გადაგიყვანს, როგორც `git switch`.',
      },
    },
    {
      syntax: 'git checkout -b <branch>',
      text: {
        en: 'Create a branch and move onto it, like `git switch -c`.',
        ka: 'ბრანჩს ქმნის და მასზე გადაგიყვანს, როგორც `git switch -c`.',
      },
    },
    {
      syntax: 'git checkout <commit>',
      text: {
        en: 'Visit a commit (detached HEAD), like `git switch --detach`.',
        ka: 'კომიტზე გადაგიყვანს (მოწყვეტილი HEAD), როგორც `git switch --detach`.',
      },
    },
  ],
  options: [
    {
      flag: '-b <name>',
      text: { en: 'Create the branch first.', ka: 'ჯერ ბრანჩს ქმნის.' },
    },
    {
      flag: '--detach',
      text: {
        en: 'Point HEAD straight at a commit, even when given a branch name.',
        ka: 'HEAD-ს პირდაპირ კომიტზე გადაიყვანს, მაშინაც, როცა ბრანჩის სახელს მიუთითებ.',
      },
    },
  ],
  concepts: ['switching', 'head'],
  examples: {
    old: {
      files: RECIPE,
      setup: TWO_COMMITS,
      commands: ['git checkout -b spicy', 'git checkout main'],
    },
  },
  text: {
    en: {
      summary:
        'The older way to switch branches and visit commits. git switch does the same job more clearly.',
      body: [
        { type: 'example', example: 'old', caption: 'Create a branch, then go back to main.' },
        {
          type: 'note',
          tone: 'tip',
          text: 'In real Git, `git checkout -- <file>` also throws away edits. HEADstart uses `git restore` for that.',
        },
      ],
    },
    ka: {
      summary:
        'ბრანჩებს შორის გადართვისა და კომიტების სტუმრობის ძველი გზა. git switch იგივეს უფრო გასაგებად აკეთებს.',
      body: [
        { type: 'example', example: 'old', caption: 'ბრანჩის შექმნა და მერე main-ზე დაბრუნება.' },
        {
          type: 'note',
          tone: 'tip',
          text: 'ნამდვილ Git-ში `git checkout -- <file>` შესწორებებსაც გადაყრის. HEADstart ამისთვის `git restore`-ს იყენებს.',
        },
      ],
    },
  },
};
