import type { Concept } from '../types';

const SETUP = [
  'git init',
  'git add recipe.txt',
  'git commit -m "Add recipe"',
  'git switch -c dessert',
  'echo "Churchkhela" > dessert.txt',
  'git add dessert.txt',
  'git commit -m "Add dessert"',
  'git switch main',
];

export const switching: Concept = {
  slug: 'switching',
  world: 2,
  commands: [
    'git switch <branch>',
    'git switch -c <branch>',
    'git switch -',
    'git checkout <branch>',
  ],
  levels: ['2.1', '2.2', '2.3'],
  related: ['branches', 'head', 'three-areas'],
  examples: {
    swap: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: SETUP,
      commands: ['ls', 'git switch dessert', 'ls', 'git switch -', 'ls'],
    },
    create: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'],
      commands: ['git switch -c salads', 'git branch'],
      graph: true,
    },
    blocked: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: [
        ...SETUP.slice(0, 3),
        'git switch -c spicy',
        'echo "- pepper" >> recipe.txt',
        'git commit -am "Add pepper"',
        'git switch main',
        'echo "- salt" >> recipe.txt',
      ],
      commands: [
        { cmd: 'git switch spicy', fails: true },
        'git commit -am "Add salt"',
        'git switch spicy',
      ],
    },
  },
  text: {
    en: {
      title: 'Switching branches',
      summary:
        "git switch moves you to another branch: your files change to match that branch's latest commit, and new commits land there.",
      body: [
        { type: 'h', text: 'What happens when you switch' },
        {
          type: 'p',
          text: 'Switching does two things at once:',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            '[HEAD](head) moves to the other branch, so your next commit goes there.',
            "The working directory changes to match that branch's latest commit: files appear, disappear or change.",
          ],
        },
        {
          type: 'example',
          example: 'swap',
          caption:
            'dessert.txt appears on the dessert branch and disappears again on main. git switch - goes back to the previous branch.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: "Nothing is lost when a file disappears. It is safe in the other branch's commits and comes back when you switch back.",
        },
        { type: 'h', text: 'Create and switch in one step' },
        {
          type: 'p',
          text: '`git switch -c <name>` creates a new [branch](branches) where you are and moves onto it. This is the usual way to start new work.',
        },
        { type: 'example', example: 'create', caption: 'A new branch, and HEAD is already on it.' },
        { type: 'h', text: 'When Git refuses to switch' },
        {
          type: 'p',
          text: 'If you have uncommitted changes to a file that is different on the other branch, switching would overwrite them. Git stops and tells you which files are in the way. Commit the changes first (or throw them away with [git restore](undo)), then switch.',
        },
        {
          type: 'example',
          example: 'blocked',
          caption:
            'The unsaved salt would be overwritten, so Git refuses. After a commit, switching works.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Changes to files that are the same on both branches simply come with you when you switch.',
        },
        { type: 'h', text: 'git switch or git checkout?' },
        {
          type: 'p',
          text: '`git checkout` is the older command. It switches branches too (`git checkout dessert`, `git checkout -b new`), but it also does other jobs, which confuses people. `git switch` only switches. Both work in HEADstart; you will see `checkout` in older guides.',
        },
        {
          type: 'table',
          head: ['git switch', 'git checkout'],
          rows: [
            ['`git switch dessert`', '`git checkout dessert`'],
            ['`git switch -c dessert`', '`git checkout -b dessert`'],
            ['`git switch --detach <commit>`', '`git checkout <commit>`'],
          ],
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: '`git switch dessert` when dessert does not exist yet gives an error. Add `-c` to create it.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Committing on the wrong branch. Check the first line of `git status` before you commit.',
        },
      ],
    },
    ka: {
      title: 'ბრანჩებს შორის გადართვა',
      summary:
        'git switch სხვა ბრანჩზე გადაგიყვანს: შენი ფაილები იმ ბრანჩის ბოლო კომიტს ემთხვევა და ახალი კომიტები იქ მოხვდება.',
      body: [
        { type: 'h', text: 'რა ხდება გადართვისას' },
        {
          type: 'p',
          text: 'გადართვა ერთდროულად ორ რამეს აკეთებს:',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            '[HEAD](head) სხვა ბრანჩზე გადადის, ამიტომ შემდეგი კომიტი იქ მოხვდება.',
            'სამუშაო საქაღალდე იმ ბრანჩის ბოლო კომიტს ემთხვევა: ფაილები ჩნდება, ქრება ან იცვლება.',
          ],
        },
        {
          type: 'example',
          example: 'swap',
          caption:
            'dessert.txt dessert ბრანჩზე ჩნდება და main-ზე ისევ ქრება. git switch - წინა ბრანჩზე გაბრუნებს.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'ფაილის გაქრობისას არაფერი იკარგება. ის სხვა ბრანჩის კომიტებშია დაცული და უკან გადართვისას დაბრუნდება.',
        },
        { type: 'h', text: 'შექმნა და გადართვა ერთ ნაბიჯად' },
        {
          type: 'p',
          text: '`git switch -c <name>` ახალ [ბრანჩს](branches) იქ ქმნის, სადაც ხარ, და მასზე გადაგიყვანს. ახალი სამუშაოს დაწყების ჩვეული გზა სწორედ ესაა.',
        },
        { type: 'example', example: 'create', caption: 'ახალი ბრანჩი და HEAD უკვე მასზეა.' },
        { type: 'h', text: 'როცა Git გადართვაზე უარს ამბობს' },
        {
          type: 'p',
          text: 'თუ ფაილში დაუკომიტებელი ცვლილებები გაქვს და ეს ფაილი სხვა ბრანჩზე განსხვავებულია, გადართვა მათ გადააწერდა. Git ჩერდება და გეუბნება, რომელი ფაილები უშლის ხელს. ჯერ ცვლილებები დააკომიტე (ან [git restore](undo)-ით გადაყარე), მერე გადაერთე.',
        },
        {
          type: 'example',
          example: 'blocked',
          caption:
            'გადართვა შეუნახავ მარილს გადააწერდა, ამიტომ Git უარს ამბობს. კომიტის შემდეგ გადართვა მუშაობს.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'ცვლილებები იმ ფაილებში, რომლებიც ორივე ბრანჩზე ერთნაირია, გადართვისას უბრალოდ თან მოგყვება.',
        },
        { type: 'h', text: 'git switch თუ git checkout?' },
        {
          type: 'p',
          text: '`git checkout` უფრო ძველი ბრძანებაა. ისიც გადართავს ბრანჩებს (`git checkout dessert`, `git checkout -b new`), მაგრამ სხვა საქმეებსაც აკეთებს, რაც ხალხს აბნევს. `git switch` მხოლოდ გადართავს. HEADstart-ში ორივე მუშაობს; `checkout`-ს ძველ სახელმძღვანელოებში ნახავ.',
        },
        {
          type: 'table',
          head: ['git switch', 'git checkout'],
          rows: [
            ['`git switch dessert`', '`git checkout dessert`'],
            ['`git switch -c dessert`', '`git checkout -b dessert`'],
            ['`git switch --detach <commit>`', '`git checkout <commit>`'],
          ],
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: '`git switch dessert` შეცდომას იძლევა, თუ dessert ჯერ არ არსებობს. შესაქმნელად `-c` დაამატე.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'კომიტი არასწორ ბრანჩზე. კომიტამდე `git status`-ის პირველი ხაზი შეამოწმე.',
        },
      ],
    },
  },
};
