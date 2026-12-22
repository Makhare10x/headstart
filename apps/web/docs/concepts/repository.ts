import type { Concept } from '../types';

export const repository: Concept = {
  slug: 'repository',
  world: 1,
  commands: ['git init'],
  levels: ['0.1', '0.3', '1.1'],
  related: ['three-areas', 'commits'],
  examples: {
    init: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      commands: ['ls', { cmd: 'git status', fails: true }, 'git init', 'git status'],
    },
    twice: {
      setup: ['git init'],
      commands: ['git init'],
    },
  },
  text: {
    en: {
      title: 'Repository',
      summary:
        'A repository is a project folder that Git watches. It keeps every saved version of your files, so you can always go back.',
      body: [
        { type: 'h', text: 'What it is' },
        {
          type: 'p',
          text: 'A **repository** (or "repo") is an ordinary folder plus a hidden `.git` folder inside it. Your files stay where they are. The `.git` folder is Git\'s notebook: it holds every snapshot you save, every branch and the whole history of the project.',
        },
        {
          type: 'p',
          text: 'Until you create a repository, Git ignores the folder completely. Git commands there only answer that this is not a repository.',
        },
        { type: 'h', text: 'Why it matters' },
        {
          type: 'list',
          items: [
            'You can save a snapshot of the project at any moment and return to it later.',
            'You can see who changed what, and when.',
            'You can try an idea on a [branch](branches) without breaking the working version.',
          ],
        },
        { type: 'h', text: 'Create one with git init' },
        {
          type: 'p',
          text: "`git init` turns the current folder into a repository. Run it once per project, in the project's top folder. It creates the `.git` folder and an empty first branch called `main`.",
        },
        {
          type: 'example',
          example: 'init',
          caption:
            'Before git init, Git refuses to work here. After it, git status has something to say.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: '`git init` does not save your files yet. The repository starts empty: you choose what goes into it with [staging](staging) and [commits](commits).',
        },
        { type: 'h', text: 'Running it twice' },
        {
          type: 'p',
          text: 'Running `git init` again in the same folder is safe. Git notices the repository and leaves your history alone.',
        },
        { type: 'example', example: 'twice', caption: 'A second git init changes nothing.' },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Running `git init` in the wrong folder, such as your home folder, makes Git watch everything inside it. Always check where you are first: `pwd` prints the current folder.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Never edit or delete the `.git` folder by hand. Deleting it deletes the whole history; your files stay, but every saved version is gone.',
        },
      ],
    },
    ka: {
      title: 'რეპოზიტორი',
      summary:
        'რეპოზიტორი პროექტის საქაღალდეა, რომელსაც Git თვალყურს ადევნებს. ის ინახავს შენი ფაილების ყველა შენახულ ვერსიას, ამიტომ ყოველთვის შეგიძლია უკან დაბრუნდე.',
      body: [
        { type: 'h', text: 'რა არის' },
        {
          type: 'p',
          text: '**რეპოზიტორი** (მოკლედ „რეპო“) ჩვეულებრივი საქაღალდეა, რომლის შიგნითაც დამალული `.git` საქაღალდეა. შენი ფაილები თავის ადგილზე რჩება. `.git` საქაღალდე Git-ის რვეულია: მასში ინახება ყველა ანაბეჭდი (snapshot), რომელსაც შეინახავ, ყველა ბრანჩი და პროექტის მთელი ისტორია.',
        },
        {
          type: 'p',
          text: 'სანამ რეპოზიტორს შექმნი, Git ამ საქაღალდეს საერთოდ ვერ ხედავს. Git-ის ბრძანებები მხოლოდ იმას გიპასუხებს, რომ ეს რეპოზიტორი არ არის.',
        },
        { type: 'h', text: 'რატომ არის მნიშვნელოვანი' },
        {
          type: 'list',
          items: [
            'ნებისმიერ დროს შეგიძლია პროექტის ანაბეჭდი შეინახო და მოგვიანებით მას დაუბრუნდე.',
            'ხედავ, ვინ რა შეცვალა და როდის.',
            'ახალი იდეის გამოცდა შეგიძლია [ბრანჩზე](branches) ისე, რომ სამუშაო ვერსია არ გააფუჭო.',
          ],
        },
        { type: 'h', text: 'შექმნა git init-ით' },
        {
          type: 'p',
          text: '`git init` მიმდინარე საქაღალდეს რეპოზიტორად აქცევს. ერთ პროექტზე ერთხელ გაუშვი, პროექტის მთავარ საქაღალდეში. ის ქმნის `.git` საქაღალდეს და ცარიელ პირველ ბრანჩს, სახელად `main`.',
        },
        {
          type: 'example',
          example: 'init',
          caption:
            'git init-მდე Git აქ მუშაობაზე უარს ამბობს. მის შემდეგ git status-ს უკვე აქვს სათქმელი.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: '`git init` შენს ფაილებს ჯერ არ ინახავს. რეპოზიტორი ცარიელი იწყება: რა მოხვდება მასში, შენ წყვეტ [მომზადებითა](staging) და [კომიტებით](commits).',
        },
        { type: 'h', text: 'ორჯერ გაშვება' },
        {
          type: 'p',
          text: '`git init`-ის იმავე საქაღალდეში ხელახლა გაშვება უსაფრთხოა. Git შეამჩნევს რეპოზიტორს და შენს ისტორიას არ შეეხება.',
        },
        { type: 'example', example: 'twice', caption: 'მეორე git init არაფერს ცვლის.' },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'თუ `git init`-ს არასწორ საქაღალდეში გაუშვებ, მაგალითად, შენს საწყის (home) საქაღალდეში, Git მის შიგნით ყველაფერს დაუწყებს თვალყურის დევნებას. ჯერ შეამოწმე, სად ხარ: `pwd` მიმდინარე საქაღალდეს გიჩვენებს.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`.git` საქაღალდე ხელით არასოდეს შეცვალო ან წაშალო. მისი წაშლა მთელ ისტორიას შლის: ფაილები დარჩება, მაგრამ ყველა შენახული ვერსია დაიკარგება.',
        },
      ],
    },
  },
};
