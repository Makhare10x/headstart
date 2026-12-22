import type { Concept } from '../types';

const PRICES = { 'prices.txt': 'Khachapuri: 1O\n' };
/** experiment has a spicy menu with a price fix in the middle. HEAD is on main. */
const EXPERIMENT = [
  'git init',
  'git add .',
  'git commit -m "Open the café"',
  'git switch -c experiment',
  'echo "Spicy menu" > spicy.txt',
  'git add spicy.txt',
  'git commit -m "Start a spicy menu"',
  'echo "Khachapuri: 10" > prices.txt',
  'git commit -am "Fix the price typo"',
  'echo "- spicy lobio" >> spicy.txt',
  'git commit -am "Add spicy lobio"',
  'git switch main',
];

export const cherryPick: Concept = {
  slug: 'cherry-pick',
  world: 4,
  commands: ['git cherry-pick <commit>', 'git cherry-pick --continue', 'git cherry-pick --abort'],
  levels: ['4.5'],
  related: ['rebase', 'branches', 'merging'],
  examples: {
    pick: {
      files: PRICES,
      setup: EXPERIMENT,
      commands: ['git log --oneline --all', 'git cherry-pick experiment~1', 'cat prices.txt'],
      graph: true,
    },
    range: {
      files: PRICES,
      setup: EXPERIMENT,
      commands: ['git cherry-pick main..experiment', 'git log --oneline'],
    },
  },
  text: {
    en: {
      title: 'Copying a commit with cherry-pick',
      summary:
        'git cherry-pick copies one commit from anywhere onto the branch you are on. The copy has the same change and message, but a new hash.',
      body: [
        { type: 'h', text: 'One commit, not the whole branch' },
        {
          type: 'p',
          text: 'A [merge](merging) brings in every commit of a branch. Sometimes you need just one, like a bug fix made on a branch that is not ready yet. `git cherry-pick <commit>` replays that one commit on top of your branch.',
        },
        {
          type: 'example',
          example: 'pick',
          caption: 'main gets only the price fix. The spicy menu stays on experiment.',
        },
        {
          type: 'p',
          text: 'The copy is a **new commit**: same change, same message and author, new hash. The original stays where it was. If the change clashes with your branch, Git stops: fix the file, `git add` it and run `git cherry-pick --continue`, or undo with `git cherry-pick --abort`.',
        },
        { type: 'h', text: 'Several commits' },
        {
          type: 'p',
          text: 'Name several commits to copy them in order. `A..B` means "the commits on B that A lacks", oldest first.',
        },
        {
          type: 'example',
          example: 'range',
          caption: 'Copies all three experiment commits onto main.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: '[rebase](rebase) is many cherry-picks in a row: it copies every commit of your branch onto another branch.',
        },
      ],
    },
    ka: {
      title: 'კომიტის ამორჩევა (cherry-pick)',
      summary:
        'git cherry-pick ერთ კომიტს ნებისმიერი ადგილიდან იმ ბრანჩზე აკოპირებს, რომელზეც დგახარ. ასლს იგივე ცვლილება და შეტყობინება აქვს, მაგრამ ახალი ჰეში (hash).',
      body: [
        { type: 'h', text: 'ერთი კომიტი და არა მთელი ბრანჩი' },
        {
          type: 'p',
          text: '[გაერთიანება](merging) ბრანჩის ყველა კომიტს მოიტანს. ზოგჯერ მხოლოდ ერთი გჭირდება, მაგალითად, შეცდომის გასწორება, რომელიც ჯერ დაუმთავრებელ ბრანჩზე გაკეთდა. ამორჩევა (cherry-pick), ანუ `git cherry-pick <კომიტი>`, მხოლოდ ამ კომიტს აწყობს შენი ბრანჩის თავზე.',
        },
        {
          type: 'example',
          example: 'pick',
          caption: 'main მხოლოდ ფასის გასწორებას იღებს. ცხარე მენიუ experiment-ზე რჩება.',
        },
        {
          type: 'p',
          text: 'ასლი **ახალი კომიტია**: იგივე ცვლილება, იგივე შეტყობინება და ავტორი, ახალი ჰეში (hash). ორიგინალი თავის ადგილზე რჩება. თუ ცვლილება შენს ბრანჩს დაეჯახა, Git ჩერდება: გაასწორე ფაილი, მოამზადე `git add`-ით და გაუშვი `git cherry-pick --continue`, ან გააუქმე `git cherry-pick --abort`-ით.',
        },
        { type: 'h', text: 'რამდენიმე კომიტი' },
        {
          type: 'p',
          text: 'რამდენიმე კომიტი მიუთითე და ისინი რიგრიგობით დაკოპირდება. `A..B` ნიშნავს „B-ს კომიტებს, რომლებიც A-ს არ აქვს“, უძველესიდან დაწყებული.',
        },
        {
          type: 'example',
          example: 'range',
          caption: 'experiment-ის სამივე კომიტს main-ზე აკოპირებს.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: '[ბაზის შეცვლა (rebase)](rebase) ზედიზედ ბევრი ამორჩევაა: ის შენი ბრანჩის ყველა კომიტს სხვა ბრანჩზე აკოპირებს.',
        },
      ],
    },
  },
};
