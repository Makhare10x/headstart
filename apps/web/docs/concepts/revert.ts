import type { Concept } from '../types';

const PRICES = { 'prices.txt': 'Khachapuri: 10\n' };
const SHARED = [
  'git init',
  'git add .',
  'git commit -m "Open the café"',
  'echo "Khachapuri: 15" > prices.txt',
  'git commit -am "Raise the price"',
  'echo "Lobiani: 8" > lobiani.txt',
  'git add lobiani.txt',
  'git commit -m "Add lobiani"',
];

export const revert: Concept = {
  slug: 'revert',
  world: 4,
  commands: ['git revert <commit>', 'git revert --abort', 'git revert --continue'],
  levels: ['4.3'],
  related: ['reset', 'history', 'merging'],
  examples: {
    revert: {
      files: PRICES,
      setup: SHARED,
      commands: ['git revert HEAD~1', 'cat prices.txt', 'git log --oneline'],
      graph: true,
    },
    message: {
      files: PRICES,
      setup: [...SHARED, 'git revert HEAD~1'],
      commands: ['git log -n 1'],
    },
  },
  text: {
    en: {
      title: 'Undoing shared commits with revert',
      summary:
        'git revert undoes a commit by adding a new commit that does the opposite. History is not rewritten, so it is safe for commits your team already has.',
      body: [
        { type: 'h', text: 'An undo you can share' },
        {
          type: 'p',
          text: '[reset](reset) removes commits from a branch. That is fine for your own work, but if teammates already have those commits, their history and yours no longer match. `git revert <commit>` leaves history alone and adds a **new** commit that takes the change back.',
        },
        {
          type: 'example',
          example: 'revert',
          caption: 'The price is 10 again, and "Raise the price" stays in history.',
        },
        {
          type: 'p',
          text: 'Git writes the message for you, with the hash of the commit it undoes. The commit to undo can be any commit, not only the last one; later commits keep their changes.',
        },
        {
          type: 'example',
          example: 'message',
          caption: 'The new commit says which commit it reverts.',
        },
        { type: 'h', text: 'When a revert conflicts' },
        {
          type: 'p',
          text: 'If a later commit changed the same lines, Git cannot take the change back by itself. It stops like a [merge](merging) with a conflict: fix the file, `git add` it and run `git revert --continue`. Or give up with `git revert --abort`.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Reverting a revert brings the change back. Git calls that commit `Reapply "..."`.',
        },
      ],
    },
    ka: {
      title: 'საერთო კომიტების გაუქმება (revert)',
      summary:
        'git revert კომიტს აუქმებს ახალი კომიტით, რომელიც საპირისპიროს აკეთებს. ისტორია არ იწერება თავიდან, ამიტომ ეს უსაფრთხოა კომიტებისთვის, რომლებიც გუნდს უკვე აქვს.',
      body: [
        { type: 'h', text: 'გაუქმება, რომელსაც გაუზიარებ' },
        {
          type: 'p',
          text: '[უკან დაბრუნება (reset)](reset) ბრანჩიდან კომიტებს შლის. შენი სამუშაოსთვის ეს კარგია, მაგრამ თუ ეს კომიტები გუნდის წევრებს უკვე აქვთ, მათი და შენი ისტორია აღარ დაემთხვევა. გაუქმება (revert), ანუ `git revert <კომიტი>`, ისტორიას არ ეხება და **ახალ** კომიტს ამატებს, რომელიც ცვლილებას უკან აბრუნებს.',
        },
        {
          type: 'example',
          example: 'revert',
          caption: 'ფასი ისევ 10-ია, „Raise the price“ კი ისტორიაში რჩება.',
        },
        {
          type: 'p',
          text: 'შეტყობინებას Git თავად წერს, გაუქმებული კომიტის ჰეშით (hash). გასაუქმებელი შეიძლება ნებისმიერი კომიტი იყოს და არა მხოლოდ ბოლო; მომდევნო კომიტები თავიანთ ცვლილებებს ინარჩუნებს.',
        },
        {
          type: 'example',
          example: 'message',
          caption: 'ახალი კომიტი გეუბნება, რომელ კომიტს აუქმებს.',
        },
        { type: 'h', text: 'როცა გაუქმება კონფლიქტს იწვევს' },
        {
          type: 'p',
          text: 'თუ მომდევნო კომიტმა იგივე ხაზები შეცვალა, Git ცვლილებას თავისით ვერ დააბრუნებს. ის ისე ჩერდება, როგორც კონფლიქტიანი [გაერთიანება](merging): გაასწორე ფაილი, მოამზადე `git add`-ით და გაუშვი `git revert --continue`. ან გადაიფიქრე `git revert --abort`-ით.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'გაუქმების გაუქმება ცვლილებას აბრუნებს. Git ასეთ კომიტს `Reapply "..."`-ს უწოდებს.',
        },
      ],
    },
  },
};
