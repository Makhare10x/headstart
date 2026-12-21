import type { Concept } from '../types';

export const staging: Concept = {
  slug: 'staging',
  world: 1,
  commands: ['git add <file>', 'git add .', 'git add -A', 'git rm <file>', 'git mv <file> <new>'],
  levels: ['1.2', '1.5'],
  related: ['three-areas', 'commits', 'diff', 'undo'],
  examples: {
    pick: {
      files: { 'recipe.txt': 'Khachapuri\n', 'notes.txt': 'buy more cheese\n' },
      setup: ['git init'],
      commands: ['git add recipe.txt', 'git status'],
    },
    all: {
      files: { 'recipe.txt': 'Khachapuri\n', 'menu.txt': 'Monday: lobio\n' },
      setup: ['git init'],
      commands: ['git add .', 'git status -s'],
    },
    restage: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'],
      commands: [
        'echo "- cheese" >> recipe.txt',
        'git add recipe.txt',
        'echo "- egg" >> recipe.txt',
        'git status -s',
      ],
    },
    tidy: {
      files: { 'recipe.txt': 'Khachapuri\n', 'draft.txt': 'maybe soup?\n' },
      setup: ['git init', 'git add .', 'git commit -m "Start"'],
      commands: ['git rm draft.txt', 'git mv recipe.txt khachapuri.txt', 'git status -s'],
    },
    missing: {
      setup: ['git init'],
      commands: [{ cmd: 'git add recpie.txt', fails: true }],
    },
  },
  text: {
    en: {
      title: 'Staging',
      summary:
        'Staging means choosing which changes go into the next commit. git add puts a change in the staging area; nothing is saved until you commit.',
      body: [
        { type: 'h', text: 'What it is' },
        {
          type: 'p',
          text: 'The **staging area** (also called the index) is a waiting room between your files and the history. You put changes there with `git add`, check them, and then save them all at once with a [commit](commits).',
        },
        {
          type: 'p',
          text: 'Why not save everything straight away? Because a good commit holds one idea. If you fixed a typo and also started a new feature, staging lets you commit the typo fix on its own and keep the half-done feature out.',
        },
        { type: 'h', text: 'Stage one file' },
        {
          type: 'p',
          text: '`git add <file>` stages one file, exactly as it is right now. You can list several files: `git add recipe.txt menu.txt`.',
        },
        {
          type: 'example',
          example: 'pick',
          caption: 'Only recipe.txt is staged; notes.txt stays untracked.',
        },
        { type: 'h', text: 'Stage everything' },
        {
          type: 'p',
          text: '`git add .` stages every change in the current folder and below it: new files, edits and deletions. `git add -A` does the same for the whole repository.',
        },
        { type: 'example', example: 'all', caption: 'Both new files are staged at once.' },
        {
          type: 'note',
          tone: 'tip',
          text: 'Run [git diff](diff) before `git add .`, so you know exactly what you are about to stage.',
        },
        { type: 'h', text: 'Staging takes a copy' },
        {
          type: 'p',
          text: '`git add` stages the file as it is at that moment. If you edit it again afterwards, the new edit is not staged. `git status -s` then shows `MM`: one change staged, a newer one not.',
        },
        {
          type: 'example',
          example: 'restage',
          caption:
            'The cheese is staged; the egg, added later, is not. Run git add again to stage it too.',
        },
        { type: 'h', text: 'Delete and rename' },
        {
          type: 'p',
          text: 'Deleting or renaming a file is a change too. `git rm` deletes a file and stages the deletion; `git mv` renames a file and stages the rename. See [git rm](/commands/git-rm) and [git mv](/commands/git-mv).',
        },
        {
          type: 'example',
          example: 'tidy',
          caption: 'Both changes are staged at once: D for the deleted file, R for the rename.',
        },
        { type: 'h', text: 'Changed your mind?' },
        {
          type: 'p',
          text: '`git restore --staged <file>` takes a file out of the staging area and keeps your edits in the working directory. See [Undoing changes](undo).',
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'A typo in the file name gives an error, and nothing is staged. Press Tab to complete file names.',
        },
        { type: 'example', example: 'missing', caption: 'recpie.txt does not exist.' },
        {
          type: 'note',
          tone: 'warn',
          text: '`git add .` also stages files you did not mean to share, like passwords or notes. Check `git status` before you commit.',
        },
      ],
    },
    ka: {
      title: 'მომზადება',
      summary:
        'მომზადება ნიშნავს იმის არჩევას, თუ რომელი ცვლილებები მოხვდება შემდეგ კომიტში. git add ცვლილებას მოსამზადებელ არეში დებს; სანამ არ დააკომიტებ, არაფერი ინახება.',
      body: [
        { type: 'h', text: 'რა არის' },
        {
          type: 'p',
          text: '**მოსამზადებელი არე** (მას ინდექსსაც ეძახიან) მოსაცდელი ოთახია შენს ფაილებსა და ისტორიას შორის. ცვლილებებს იქ `git add`-ით დებ, ამოწმებ და მერე ყველას ერთად ინახავ [კომიტით](commits).',
        },
        {
          type: 'p',
          text: 'რატომ არ ვინახავთ ყველაფერს პირდაპირ? იმიტომ, რომ კარგი კომიტი ერთ იდეას შეიცავს. თუ შეცდომა გაასწორე და თან ახალი ფუნქციის წერაც დაიწყე, მომზადება გაძლევს საშუალებას, შესწორება ცალკე დააკომიტო, ხოლო დაუმთავრებელი ფუნქცია გარეთ დატოვო.',
        },
        { type: 'h', text: 'ერთი ფაილის მომზადება' },
        {
          type: 'p',
          text: '`git add <file>` ერთ ფაილს ამზადებს, ზუსტად ისე, როგორიც ის ახლაა. შეგიძლია რამდენიმე ფაილი ჩამოთვალო: `git add recipe.txt menu.txt`.',
        },
        {
          type: 'example',
          example: 'pick',
          caption: 'მომზადებულია მხოლოდ recipe.txt; notes.txt Git-ისთვის ისევ უცნობია.',
        },
        { type: 'h', text: 'ყველაფრის მომზადება' },
        {
          type: 'p',
          text: '`git add .` ამზადებს ყველა ცვლილებას მიმდინარე საქაღალდესა და მის ქვესაქაღალდეებში: ახალ ფაილებს, შესწორებებს და წაშლებს. `git add -A` იგივეს აკეთებს მთელ რეპოზიტორში.',
        },
        { type: 'example', example: 'all', caption: 'ორივე ახალი ფაილი ერთად მომზადდა.' },
        {
          type: 'note',
          tone: 'tip',
          text: '`git add .`-მდე გაუშვი [git diff](diff), რომ ზუსტად იცოდე, რას ამზადებ.',
        },
        { type: 'h', text: 'მომზადება ასლს იღებს' },
        {
          type: 'p',
          text: '`git add` ფაილს ამზადებს ისე, როგორიც ის იმ წამსაა. თუ მერე ისევ შეასწორებ, ახალი შესწორება მომზადებული არ იქნება. `git status -s` მაშინ `MM`-ს აჩვენებს: ერთი ცვლილება მომზადებულია, უფრო ახალი კი არა.',
        },
        {
          type: 'example',
          example: 'restage',
          caption:
            'ყველი მომზადებულია; კვერცხი, რომელიც მოგვიანებით დაემატა, არა. მისი მოსამზადებლად git add ხელახლა გაუშვი.',
        },
        { type: 'h', text: 'წაშლა და სახელის გადარქმევა' },
        {
          type: 'p',
          text: 'ფაილის წაშლა ან სახელის გადარქმევაც ცვლილებაა. `git rm` ფაილს შლის და წაშლას ამზადებს; `git mv` ფაილს სახელს გადაარქმევს და გადარქმევას ამზადებს. იხილე [git rm](/commands/git-rm) და [git mv](/commands/git-mv).',
        },
        {
          type: 'example',
          example: 'tidy',
          caption: 'ორივე ცვლილება ერთბაშად მომზადდა: D წაშლილი ფაილისთვის, R გადარქმევისთვის.',
        },
        { type: 'h', text: 'გადაიფიქრე?' },
        {
          type: 'p',
          text: '`git restore --staged <file>` ფაილს მოსამზადებელი არიდან იღებს, შენს შესწორებებს კი სამუშაო საქაღალდეში ტოვებს. იხილე [ცვლილებების გაუქმება](undo).',
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'თუ ფაილის სახელს შეცდომით აკრეფ, Git შეცდომას დაგიბრუნებს და არაფერს მოამზადებს. Tab-ზე დაჭერით ტერმინალი ფაილის სახელს თავად დაასრულებს.',
        },
        { type: 'example', example: 'missing', caption: 'recpie.txt არ არსებობს.' },
        {
          type: 'note',
          tone: 'warn',
          text: '`git add .` იმ ფაილებსაც ამზადებს, რომელთა გაზიარებაც არ გინდოდა, მაგალითად, პაროლებს ან ჩანაწერებს. დაკომიტებამდე `git status` შეამოწმე.',
        },
      ],
    },
  },
};
