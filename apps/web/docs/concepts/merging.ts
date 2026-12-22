import type { Concept } from '../types';

const BOOK = { 'title.txt': 'Recipes from grandma\n', 'soups.txt': 'Soups\n' };

/** Two cooks renamed the book on two branches: merging rename into main conflicts. */
const CLASH = [
  'git init',
  'git add .',
  'git commit -m "Start the recipe book"',
  'git switch -c rename',
  'echo "Best recipes in Tbilisi" > title.txt',
  'echo "- kharcho" >> soups.txt',
  'git commit -am "Rename the book"',
  'git switch main',
  'echo "Our family recipes" > title.txt',
  'git commit -am "Pick a family title"',
];

export const merging: Concept = {
  slug: 'merging',
  world: 3,
  commands: ['git merge <branch>', 'git merge --abort', 'git merge --no-ff <branch>'],
  levels: ['3.1', '3.2', '3.3', '3.4'],
  related: ['branches', 'switching', 'diff'],
  examples: {
    fastForward: {
      files: { 'desserts.txt': 'Desserts\n' },
      setup: [
        'git init',
        'git add .',
        'git commit -m "Start the dessert page"',
        'git switch -c desserts',
        'echo "- honey cake" >> desserts.txt',
        'git commit -am "Add honey cake"',
        'git switch main',
      ],
      commands: ['git merge desserts', 'git log --oneline'],
      graph: true,
    },
    threeWay: {
      files: { 'salads.txt': 'Salads\n', 'soups.txt': 'Soups\n' },
      setup: [
        'git init',
        'git add .',
        'git commit -m "Start the recipe book"',
        'git switch -c salads',
        'echo "- tomato salad" >> salads.txt',
        'git commit -am "Add tomato salad"',
        'git switch main',
        'echo "- kharcho" >> soups.txt',
        'git commit -am "Add kharcho"',
      ],
      commands: ['git merge salads', 'git log --oneline --graph'],
      graph: true,
    },
    conflict: {
      files: BOOK,
      setup: CLASH,
      commands: [{ cmd: 'git merge rename', fails: true }, 'cat title.txt', 'git status'],
    },
    resolve: {
      files: BOOK,
      setup: CLASH,
      commands: [
        { cmd: 'git merge rename', fails: true },
        'echo "Our family recipes from Tbilisi" > title.txt',
        'git add title.txt',
        'git commit',
        'git log --oneline --graph',
      ],
      graph: true,
    },
    abort: {
      files: BOOK,
      setup: CLASH,
      commands: [
        { cmd: 'git merge rename', fails: true },
        'git merge --abort',
        'git status',
        'cat title.txt',
      ],
    },
  },
  text: {
    en: {
      title: 'Merging',
      summary:
        'git merge brings the commits of another branch into the branch you are on. Git joins the work by itself, unless both sides changed the same lines.',
      body: [
        { type: 'h', text: 'Merge into where you are' },
        {
          type: 'p',
          text: '`git merge <branch>` takes the commits of that branch and adds them to the branch [HEAD](head) is on. So first [switch](switching) to the branch that should receive the work, usually main, then merge the other one.',
        },
        {
          type: 'p',
          text: 'Git looks at three commits: the tip of your branch, the tip of the other branch, and the last commit they share. What happens next depends on whether your branch moved on since then.',
        },
        { type: 'h', text: 'Fast-forward: nothing to join' },
        {
          type: 'p',
          text: 'If your branch has no new commits of its own, the other branch is simply ahead. Git just moves your branch forward to the same commit. No new commit is made.',
        },
        {
          type: 'example',
          example: 'fastForward',
          caption: 'main had nothing new, so it slides forward to honey cake: a fast-forward.',
        },
        { type: 'h', text: 'Merge commit: two lines become one' },
        {
          type: 'p',
          text: 'If both branches have new commits, Git combines the changes and makes a **merge commit**. It is the only kind of commit with two parents: one from each branch. Your files get the changes from both sides.',
        },
        {
          type: 'example',
          example: 'threeWay',
          caption: 'The merge commit has two parents, so the graph lines join again.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Want a merge commit even when a fast-forward is possible? `git merge --no-ff <branch>` always makes one, so the graph shows where the branch was joined.',
        },
        { type: 'h', text: 'Conflicts' },
        {
          type: 'p',
          text: 'When both branches changed the same lines of a file, Git cannot know which version is right. It stops the merge, writes both versions into the file and asks you to decide. This is a **conflict**. Nothing is broken and nothing is lost.',
        },
        {
          type: 'example',
          example: 'conflict',
          caption:
            'Your version sits between <<<<<<< HEAD and =======, theirs between ======= and >>>>>>> rename.',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Open the file and keep the text you want. It can be your version, theirs, or a mix.',
            'Delete the marker lines `<<<<<<<`, `=======` and `>>>>>>>`.',
            '`git add <file>` marks the conflict as resolved.',
            "`git commit` makes the merge commit. HEADstart uses the message Git prepared, like `Merge branch 'rename'`.",
          ],
        },
        {
          type: 'example',
          example: 'resolve',
          caption:
            'One final title, git add, git commit: the merge is done. soups.txt merged by itself.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`git add` accepts a file that still has markers in it. Check the file with `cat` before you add it.',
        },
        { type: 'h', text: 'Backing out' },
        {
          type: 'p',
          text: "Not ready to sort it out? `git merge --abort` cancels the merge. Your branch, the staging area and your files go back to how they were before you typed `git merge`. While a merge waits, Git won't let you switch branches.",
        },
        {
          type: 'example',
          example: 'abort',
          caption: 'After --abort, title.txt has your old title again and status is clean.',
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Merging the wrong way round. `git merge main` while on a feature branch brings main into the feature, not the other way. Check where you are with `git status` first.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Merging with uncommitted changes. If the merge would overwrite them, Git refuses. Commit your work first.',
        },
      ],
    },
    ka: {
      title: 'გაერთიანება',
      summary:
        'git merge სხვა ბრანჩის კომიტებს იმ ბრანჩში გადმოიტანს, რომელზეც დგახარ. Git ნამუშევარს თავად აერთიანებს, თუ ორივე მხარეს ერთი და იგივე ხაზები არ შეუცვლია.',
      body: [
        { type: 'h', text: 'გაერთიანება იქ, სადაც დგახარ' },
        {
          type: 'p',
          text: '`git merge <branch>` იმ ბრანჩის კომიტებს იღებს და ამატებს ბრანჩს, რომელზეც [HEAD](head) დგას. ამიტომ ჯერ [გადადი](switching) იმ ბრანჩზე, რომელმაც ნამუშევარი უნდა მიიღოს, ჩვეულებრივ main-ზე, და მერე მეორე ბრანჩი გააერთიანე.',
        },
        {
          type: 'p',
          text: 'Git სამ კომიტს უყურებს: შენი ბრანჩის ბოლო კომიტს, მეორე ბრანჩის ბოლო კომიტს და ბოლო საერთო კომიტს. შემდეგ რა მოხდება, იმაზეა დამოკიდებული, წავიდა თუ არა შენი ბრანჩი მას შემდეგ წინ.',
        },
        { type: 'h', text: 'წინ გადაწევა (fast-forward): გასაერთიანებელი არაფერია' },
        {
          type: 'p',
          text: 'თუ შენს ბრანჩზე საკუთარი ახალი კომიტები არ არის, მეორე ბრანჩი უბრალოდ წინ არის. Git შენს ბრანჩს იმავე კომიტამდე გადაწევს. ახალი კომიტი არ იქმნება.',
        },
        {
          type: 'example',
          example: 'fastForward',
          caption:
            'main-ზე ახალი არაფერი იყო, ამიტომ ის თაფლის ნამცხვრამდე გადაიწია: ეს წინ გადაწევაა.',
        },
        { type: 'h', text: 'გაერთიანების კომიტი: ორი ხაზი ერთდება' },
        {
          type: 'p',
          text: 'თუ ორივე ბრანჩზე ახალი კომიტებია, Git ცვლილებებს აერთიანებს და ქმნის **გაერთიანების კომიტს**. ეს ერთადერთი სახის კომიტია, რომელსაც ორი მშობელი ჰყავს: თითო თითოეული ბრანჩიდან. შენს ფაილებში ორივე მხარის ცვლილებები ხვდება.',
        },
        {
          type: 'example',
          example: 'threeWay',
          caption: 'გაერთიანების კომიტს ორი მშობელი ჰყავს, ამიტომ გრაფის ხაზები ისევ ერთდება.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'გინდა გაერთიანების კომიტი მაშინაც, როცა წინ გადაწევა შესაძლებელია? `git merge --no-ff <branch>` მას ყოველთვის ქმნის, ამიტომ გრაფში ჩანს, სად შეუერთდა ბრანჩი.',
        },
        { type: 'h', text: 'კონფლიქტები' },
        {
          type: 'p',
          text: 'როცა ორივე ბრანჩმა ფაილის ერთი და იგივე ხაზები შეცვალა, Git ვერ გაიგებს, რომელი ვერსიაა სწორი. ის გაერთიანებას აჩერებს, ფაილში ორივე ვერსიას წერს და გადაწყვეტილებას შენ გთხოვს. ეს **კონფლიქტია**. არაფერი გაფუჭებულა და არაფერი დაკარგულა.',
        },
        {
          type: 'example',
          example: 'conflict',
          caption:
            'შენი ვერსია <<<<<<< HEAD-სა და =======-ს შორისაა, მათი კი =======-სა და >>>>>>> rename-ს შორის.',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'გახსენი ფაილი და დატოვე სასურველი ტექსტი. ეს შეიძლება იყოს შენი ვერსია, მათი ან ორივეს ნაზავი.',
            'წაშალე ნიშნების ხაზები: `<<<<<<<`, `=======` და `>>>>>>>`.',
            '`git add <file>` კონფლიქტს გადაწყვეტილად მონიშნავს.',
            "`git commit` გაერთიანების კომიტს ქმნის. HEADstart იყენებს შეტყობინებას, რომელიც Git-მა მოამზადა, მაგალითად: `Merge branch 'rename'`.",
          ],
        },
        {
          type: 'example',
          example: 'resolve',
          caption:
            'ერთი საბოლოო სათაური, git add, git commit: გაერთიანება დასრულდა. soups.txt თავისით გაერთიანდა.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`git add` იღებს ფაილს, რომელშიც ნიშნები ისევ დარჩა. დამატებამდე ფაილი `cat`-ით შეამოწმე.',
        },
        { type: 'h', text: 'უკან დახევა' },
        {
          type: 'p',
          text: 'ჯერ არ გინდა ამის მოგვარება? `git merge --abort` გაერთიანებას აუქმებს. შენი ბრანჩი, მოსამზადებელი არე და ფაილები იმ მდგომარეობას უბრუნდება, რომელიც `git merge`-ის აკრეფამდე იყო. სანამ გაერთიანება დაუსრულებელია, Git ბრანჩზე გადასვლის უფლებას არ მოგცემს.',
        },
        {
          type: 'example',
          example: 'abort',
          caption: '--abort-ის შემდეგ title.txt-ში ისევ შენი ძველი სათაურია და სტატუსი სუფთაა.',
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'არასწორი მიმართულებით გაერთიანება. `git merge main` ახალი ფუნქციის ბრანჩზე main-ს ამ ბრანჩში გადმოიტანს და არა პირიქით. ჯერ `git status`-ით შეამოწმე, სად ხარ.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'გაერთიანება დაუკომიტებელი ცვლილებებით. თუ გაერთიანება მათ გადააწერდა, Git უარს იტყვის. ჯერ ნამუშევარი დააკომიტე.',
        },
      ],
    },
  },
};
