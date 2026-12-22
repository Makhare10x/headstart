import type { Concept } from '../types';

const MENU = { 'menu.txt': 'Menu\n- khachapuri\n' };
/** photos has two commits; main moved on with one of its own. HEAD is on photos. */
const FORKED = [
  'git init',
  'git add .',
  'git commit -m "Start the menu"',
  'git switch -c photos',
  'echo "khachapuri.jpg" > photos.txt',
  'git add photos.txt',
  'git commit -m "Add photo list"',
  'echo "lobiani.jpg" >> photos.txt',
  'git commit -am "Add more photos"',
  'git switch main',
  'echo "- soup" >> menu.txt',
  'git commit -am "Add soup to the menu"',
  'git switch photos',
];
/** Like FORKED, but both branches change the same line of menu.txt. */
const CLASH = [
  'git init',
  'git add .',
  'git commit -m "Start the menu"',
  'git switch -c photos',
  'echo "- soup (with photo)" >> menu.txt',
  'git commit -am "Mark the soup photo"',
  'git switch main',
  'echo "- soup" >> menu.txt',
  'git commit -am "Add soup to the menu"',
  'git switch photos',
];

export const rebase: Concept = {
  slug: 'rebase',
  world: 4,
  commands: ['git rebase <branch>', 'git rebase --continue', 'git rebase --abort'],
  levels: ['4.4'],
  related: ['merging', 'branches', 'cherry-pick'],
  examples: {
    before: {
      files: MENU,
      setup: FORKED,
      commands: ['git log --oneline --graph --all'],
      graph: true,
    },
    rebase: {
      files: MENU,
      setup: FORKED,
      commands: ['git rebase main', 'git log --oneline --graph --all'],
      graph: true,
    },
    conflict: {
      files: MENU,
      setup: CLASH,
      commands: [
        { cmd: 'git rebase main', fails: true },
        'git status',
        'echo "Menu" > menu.txt',
        'echo "- khachapuri" >> menu.txt',
        'echo "- soup (with photo)" >> menu.txt',
        'git add menu.txt',
        'git rebase --continue',
      ],
      graph: true,
    },
  },
  text: {
    en: {
      title: 'Rebasing a branch',
      summary:
        'git rebase moves your branch: it replays your commits one by one on top of another branch, so history stays one straight line instead of a merge.',
      body: [
        { type: 'h', text: 'Another way to catch up' },
        {
          type: 'p',
          text: 'Your branch and main went different ways. A [merge](merging) joins them with a merge commit. A rebase instead pretends you started your work from the newest main.',
        },
        {
          type: 'example',
          example: 'before',
          caption: 'Before: photos and main split after "Start the menu".',
        },
        {
          type: 'p',
          text: '`git rebase main` takes the commits that are on your branch but not on main and replays them, one after another, on top of main. Each replay makes a **new commit**, a copy with a new hash. Then your branch moves to the last copy.',
        },
        {
          type: 'example',
          example: 'rebase',
          caption: 'After: one straight line. The photo commits have new hashes.',
        },
        { type: 'h', text: 'Conflicts, one commit at a time' },
        {
          type: 'p',
          text: 'If a replayed commit clashes with main, the rebase stops on that commit. HEAD is [detached](head) while it works. Fix the file, `git add` it and run `git rebase --continue`. `git rebase --skip` drops that commit, and `git rebase --abort` puts everything back.',
        },
        {
          type: 'example',
          example: 'conflict',
          caption: 'The rebase stops, the file is fixed, and --continue finishes the job.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Rebase rewrites history: the old commits are replaced by copies. Rebase only commits nobody else has yet. For shared branches, merge.',
        },
      ],
    },
    ka: {
      title: 'ბრანჩის ბაზის შეცვლა (rebase)',
      summary:
        'git rebase შენს ბრანჩს გადაიტანს: შენს კომიტებს სათითაოდ, სხვა ბრანჩის თავზე აწყობს თავიდან, რომ ისტორია გაერთიანების ნაცვლად ერთ სწორ ხაზად დარჩეს.',
      body: [
        { type: 'h', text: 'ბრანჩის განახლების სხვა გზა' },
        {
          type: 'p',
          text: 'შენი ბრანჩი და main სხვადასხვა მიმართულებით წავიდნენ. [გაერთიანება](merging) მათ გაერთიანების კომიტით აერთებს. ბაზის შეცვლა (rebase) კი ისე აკეთებს, თითქოს სამუშაო უახლესი main-იდან დაიწყე.',
        },
        {
          type: 'example',
          example: 'before',
          caption: 'მანამდე: photos და main „Start the menu“-ს შემდეგ გაიყვნენ.',
        },
        {
          type: 'p',
          text: '`git rebase main` იღებს კომიტებს, რომლებიც შენს ბრანჩზეა, მაგრამ main-ზე არა, და მათ სათითაოდ main-ის თავზე აწყობს. ყოველი გამეორება **ახალ კომიტს** ქმნის, ასლს ახალი ჰეშით (hash). ბოლოს შენი ბრანჩი ბოლო ასლზე გადადის.',
        },
        {
          type: 'example',
          example: 'rebase',
          caption: 'მერე: ერთი სწორი ხაზი. ფოტოების კომიტებს ახალი ჰეშები აქვს.',
        },
        { type: 'h', text: 'კონფლიქტები, თითო კომიტზე' },
        {
          type: 'p',
          text: 'თუ თავიდან აწყობილი კომიტი main-ს დაეჯახა, ბაზის შეცვლა ამ კომიტზე ჩერდება. სანამ ის მუშაობს, HEAD [მოწყვეტილია](head). გაასწორე ფაილი, მოამზადე `git add`-ით და გაუშვი `git rebase --continue`. `git rebase --skip` ამ კომიტს გამოტოვებს, `git rebase --abort` კი ყველაფერს წინა მდგომარეობას დაუბრუნებს.',
        },
        {
          type: 'example',
          example: 'conflict',
          caption: 'ბაზის შეცვლა ჩერდება, ფაილი სწორდება და --continue საქმეს ასრულებს.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ბაზის შეცვლა ისტორიას გადაწერს: ძველ კომიტებს ასლები ცვლის. ბაზა მხოლოდ იმ კომიტებს შეუცვალე, რომლებიც სხვას ჯერ არ აქვს. საერთო ბრანჩებისთვის გაერთიანება გამოიყენე.',
        },
      ],
    },
  },
};
