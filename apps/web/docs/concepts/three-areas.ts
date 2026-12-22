import type { Concept } from '../types';

export const threeAreas: Concept = {
  slug: 'three-areas',
  world: 1,
  commands: ['git status', 'git status -s'],
  levels: ['1.2', '1.3'],
  related: ['staging', 'commits', 'undo'],
  examples: {
    journey: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: ['git init'],
      commands: [
        'git status',
        'git add recipe.txt',
        'git status',
        'git commit -m "Add recipe"',
        'git status',
      ],
    },
    short: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'],
      commands: [
        'echo "- cheese" >> recipe.txt',
        'echo "Tomato" > sauce.txt',
        'git add sauce.txt',
        'git status -s',
      ],
    },
  },
  text: {
    en: {
      title: 'The three areas',
      summary:
        'Every file in a repository lives in up to three places: the working directory, the staging area and the commit history. git status tells you where each change is.',
      body: [
        { type: 'h', text: 'Three places for one file' },
        {
          type: 'p',
          text: 'Git keeps your work in three areas. A change moves down this list, and you decide when it moves:',
        },
        {
          type: 'table',
          head: ['Area', 'What it holds', 'How a change gets there'],
          rows: [
            [
              'Working directory',
              'The files you see and edit right now',
              'You edit, create or delete a file',
            ],
            ['Staging area', 'The changes you picked for the next commit', '`git add`'],
            ['Repository (history)', 'Every snapshot you saved, forever', '`git commit`'],
          ],
        },
        {
          type: 'p',
          text: 'Think of a photo shoot. The working directory is the room where everyone moves around. The staging area is the group you call in front of the camera. A commit is the photo: once taken, it does not change.',
        },
        { type: 'h', text: 'Reading git status' },
        {
          type: 'p',
          text: '`git status` is the question "where is everything?". Run it often: it never changes anything. It sorts files into groups:',
        },
        {
          type: 'list',
          items: [
            '**Untracked files**: new files Git has never saved. They are only in the working directory.',
            '**Changes not staged for commit**: files Git knows, edited since the last save, not staged yet.',
            '**Changes to be committed**: changes in the staging area, ready for the next commit.',
            '**nothing to commit, working tree clean**: all three areas match.',
          ],
        },
        {
          type: 'example',
          example: 'journey',
          caption: 'One file walks through all three areas: untracked, staged, committed.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'git status also tells you what to do next: lines like `(use "git add <file>..." ...)` are hints written by Git itself.',
        },
        { type: 'h', text: 'The short form' },
        {
          type: 'p',
          text: '`git status -s` prints one line per file. The first column is the staging area, the second is the working directory: `A` added, `M` modified, `D` deleted, `??` untracked.',
        },
        {
          type: 'example',
          example: 'short',
          caption:
            'sauce.txt is staged (A in the first column); recipe.txt is changed but not staged (M in the second).',
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Editing a file does not save it in Git. Until you [stage](staging) and [commit](commits) it, the change lives only in the working directory.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'A file can be in two groups at once: staged, then edited again. Only the staged version goes into the next commit; stage it again to include the newer edit.',
        },
      ],
    },
    ka: {
      title: 'სამი არე',
      summary:
        'რეპოზიტორში ყველა ფაილი შეიძლება სამ ადგილას იყოს: სამუშაო საქაღალდეში, მოსამზადებელ არეში და კომიტების ისტორიაში. git status გეუბნება, სად არის თითოეული ცვლილება.',
      body: [
        { type: 'h', text: 'ერთი ფაილის სამი ადგილი' },
        {
          type: 'p',
          text: 'Git შენს სამუშაოს სამ არეში ინახავს. ცვლილება ამ სიაში ზემოდან ქვემოთ გადადის და როდის გადავა, შენ წყვეტ:',
        },
        {
          type: 'table',
          head: ['არე', 'რას ინახავს', 'როგორ ხვდება იქ ცვლილება'],
          rows: [
            [
              'სამუშაო საქაღალდე',
              'ფაილები, რომლებსაც ახლა ხედავ და ასწორებ',
              'ფაილს ასწორებ, ქმნი ან შლი',
            ],
            ['მოსამზადებელი არე', 'ცვლილებები, რომლებიც შემდეგი კომიტისთვის შეარჩიე', '`git add`'],
            [
              'რეპოზიტორი (ისტორია)',
              'ყველა ანაბეჭდი (snapshot), რომელიც შეინახე, სამუდამოდ',
              '`git commit`',
            ],
          ],
        },
        {
          type: 'p',
          text: 'წარმოიდგინე ფოტოსესია. სამუშაო საქაღალდე ოთახია, სადაც ყველა დადის. მოსამზადებელი არე ის ჯგუფია, რომელსაც კამერის წინ იძახებ. კომიტი თავად ფოტოა: გადაღების შემდეგ ის აღარ იცვლება.',
        },
        { type: 'h', text: 'როგორ წავიკითხოთ git status' },
        {
          type: 'p',
          text: '`git status` პასუხობს კითხვას: „სად არის ყველაფერი?“ ხშირად გაუშვი: ის არაფერს ცვლის. ფაილებს ჯგუფებად ალაგებს:',
        },
        {
          type: 'list',
          items: [
            '**თვალყურდაუდევნელი ფაილები** (untracked files): ახალი ფაილები, რომლებიც Git-ს არასოდეს შეუნახავს. ისინი მხოლოდ სამუშაო საქაღალდეშია.',
            '**Changes not staged for commit**: ფაილები, რომლებსაც Git იცნობს, ბოლო შენახვის შემდეგ შეიცვალა, მაგრამ ჯერ არ მომზადებულა.',
            '**Changes to be committed**: ცვლილებები მოსამზადებელ არეში, შემდეგი კომიტისთვის მზად.',
            '**nothing to commit, working tree clean**: სამივე არე ერთმანეთს ემთხვევა.',
          ],
        },
        {
          type: 'example',
          example: 'journey',
          caption: 'ერთი ფაილი სამივე არეს გადის: ახალი, მომზადებული, დაკომიტებული.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'git status იმასაც გეუბნება, რა გააკეთო შემდეგ: ხაზები, როგორიცაა `(use "git add <file>..." ...)`, თავად Git-ის მინიშნებებია.',
        },
        { type: 'h', text: 'მოკლე ფორმა' },
        {
          type: 'p',
          text: '`git status -s` თითო ფაილზე ერთ ხაზს ბეჭდავს. პირველი სვეტი მოსამზადებელი არეა, მეორე სამუშაო საქაღალდე: `A` დამატებული, `M` შეცვლილი, `D` წაშლილი, `??` ახალი, Git-ისთვის უცნობი.',
        },
        {
          type: 'example',
          example: 'short',
          caption:
            'sauce.txt მომზადებულია (A პირველ სვეტში); recipe.txt შეცვლილია, მაგრამ მომზადებული არ არის (M მეორე სვეტში).',
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'ფაილის შესწორება მას Git-ში არ ინახავს. სანამ [მოამზადებ](staging) და [დააკომიტებ](commits), ცვლილება მხოლოდ სამუშაო საქაღალდეშია.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ფაილი შეიძლება ერთდროულად ორ ჯგუფში იყოს: მოამზადე და მერე ისევ შეასწორე. შემდეგ კომიტში მხოლოდ მომზადებული ვერსია მოხვდება; ახალი შესწორებისთვის ფაილი ხელახლა მოამზადე.',
        },
      ],
    },
  },
};
