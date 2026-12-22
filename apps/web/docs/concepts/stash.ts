import type { Concept } from '../types';

const CAFE = { 'title.txt': 'Café Tbilsi\n', 'menu.txt': 'Menu\n' };
/** On new-menu with an unfinished line in menu.txt, which also differs on main. */
const HALFWAY = [
  'git init',
  'git add .',
  'git commit -m "Open the café"',
  'git switch -c new-menu',
  'echo "- khachapuri" >> menu.txt',
  'git commit -am "Start the new menu"',
  'echo "- lobio (ask the chef about" >> menu.txt',
];

export const stash: Concept = {
  slug: 'stash',
  world: 4,
  commands: ['git stash', 'git stash list', 'git stash pop', 'git stash -u'],
  levels: ['4.6'],
  related: ['three-areas', 'switching', 'undo'],
  examples: {
    blocked: {
      files: CAFE,
      setup: HALFWAY,
      commands: [{ cmd: 'git switch main', fails: true }],
    },
    stash: {
      files: CAFE,
      setup: HALFWAY,
      commands: ['git stash', 'git status', 'git stash list', 'git switch main'],
    },
    pop: {
      files: CAFE,
      setup: [
        ...HALFWAY,
        'git stash',
        'git switch main',
        'echo "Café Tbilisi" > title.txt',
        'git commit -am "Fix the café name"',
        'git switch new-menu',
      ],
      commands: ['git stash pop', 'cat menu.txt'],
    },
  },
  text: {
    en: {
      title: 'Parking work with stash',
      summary:
        'git stash puts your uncommitted changes in a drawer and cleans your files, so you can switch branches or fix something else. git stash pop brings them back.',
      body: [
        { type: 'h', text: 'When you are not ready to commit' },
        {
          type: 'p',
          text: 'You are halfway through a change when something urgent comes up on another branch. Git will not [switch](switching) if your unfinished change would be overwritten, and the work is not ready to commit.',
        },
        {
          type: 'example',
          example: 'blocked',
          caption: 'Git refuses: the unfinished line in menu.txt is in the way.',
        },
        {
          type: 'p',
          text: '`git stash` saves your staged and unstaged changes in the **stash** and makes your files match the last commit again. Now you can switch freely. `git stash list` shows what is saved; the newest entry is `stash@{0}`.',
        },
        {
          type: 'example',
          example: 'stash',
          caption: 'The folder is clean, so switching works.',
        },
        { type: 'h', text: 'Bring it back' },
        {
          type: 'p',
          text: '`git stash pop` puts the newest entry back into your files and removes it from the stash. `git stash apply` does the same but keeps the entry. If the saved change clashes with commits made since, you get a conflict: fix it, `git add` the file, then `git stash drop`.',
        },
        {
          type: 'example',
          example: 'pop',
          caption: 'Back on new-menu, the unfinished line returns.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Plain `git stash` leaves new, untracked files where they are. Add `-u` to park them too.',
        },
      ],
    },
    ka: {
      title: 'სამუშაოს გადანახვა (stash)',
      summary:
        'git stash დაუკომიტებელ ცვლილებებს უჯრაში ინახავს და ფაილებს ასუფთავებს, რომ ბრანჩზე გადახვიდე ან სხვა რამ გაასწორო. git stash pop მათ აბრუნებს.',
      body: [
        { type: 'h', text: 'როცა დასაკომიტებლად ჯერ მზად არ ხარ' },
        {
          type: 'p',
          text: 'ცვლილების შუაში ხარ, როცა სხვა ბრანჩზე რაღაც სასწრაფო გამოჩნდება. Git ბრანჩზე არ [გადავა](switching), თუ დაუმთავრებელ ცვლილებას გადაეწერება, სამუშაო კი დასაკომიტებლად ჯერ მზად არ არის.',
        },
        {
          type: 'example',
          example: 'blocked',
          caption: 'Git უარს ამბობს: menu.txt-ის დაუმთავრებელი ხაზი ხელს უშლის.',
        },
        {
          type: 'p',
          text: '`git stash` მომზადებულ და მოუმზადებელ ცვლილებებს **გადანახვაში** (stash) ინახავს და ფაილებს ისევ ბოლო კომიტს ამსგავსებს. ახლა თავისუფლად გადახვალ. `git stash list` შენახულს გაჩვენებს; უახლესი ჩანაწერია `stash@{0}`.',
        },
        {
          type: 'example',
          example: 'stash',
          caption: 'საქაღალდე სუფთაა, ამიტომ გადასვლა გამოდის.',
        },
        { type: 'h', text: 'დააბრუნე' },
        {
          type: 'p',
          text: '`git stash pop` უახლეს ჩანაწერს ფაილებში აბრუნებს და გადანახვიდან შლის. `git stash apply` იგივეს აკეთებს, მაგრამ ჩანაწერს ინახავს. თუ შენახული ცვლილება მას შემდეგ გაკეთებულ კომიტებს დაეჯახა, კონფლიქტი წარმოიქმნება: გაასწორე, ფაილი `git add`-ით მოამზადე და მერე გაუშვი `git stash drop`.',
        },
        {
          type: 'example',
          example: 'pop',
          caption: 'new-menu-ზე დაბრუნებისას დაუმთავრებელი ხაზიც ბრუნდება.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'უბრალო `git stash` ახალ, თვალყურდაუდევნელ (untracked) ფაილებს ადგილზე ტოვებს. მათ გადასადებად `-u` დაამატე.',
        },
      ],
    },
  },
};
