import type { Concept } from '../types';

const SETUP = ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'];

export const branches: Concept = {
  slug: 'branches',
  world: 2,
  commands: ['git branch', 'git branch <name>', 'git branch -d <name>', 'git branch -D <name>'],
  levels: ['2.1', '2.2', '2.5'],
  related: ['switching', 'head', 'merging'],
  examples: {
    create: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: SETUP,
      commands: ['git branch dessert', 'git branch'],
      graph: true,
    },
    split: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: SETUP,
      commands: [
        'git switch -c dessert',
        'echo "Churchkhela" > dessert.txt',
        'git add dessert.txt',
        'git commit -m "Add dessert"',
        'git switch main',
        'echo "- cheese" >> recipe.txt',
        'git commit -am "Add cheese"',
      ],
      graph: true,
    },
    delete: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: [
        ...SETUP,
        'git branch old-idea',
        'git switch -c experiment',
        'echo "Pineapple" > pizza.txt',
        'git add pizza.txt',
        'git commit -m "Try pineapple"',
        'git switch main',
      ],
      commands: [
        'git branch -d old-idea',
        { cmd: 'git branch -d experiment', fails: true },
        'git branch -D experiment',
        'git branch',
      ],
    },
  },
  text: {
    en: {
      title: 'Branches',
      summary:
        "A branch is a movable name that points at a commit. Branches let you work on several ideas side by side without them getting in each other's way.",
      body: [
        { type: 'h', text: 'What it is' },
        {
          type: 'p',
          text: 'A **branch** is just a name, like `main` or `dessert`, stuck to one [commit](commits). When you commit on a branch, the name moves forward to the new commit. That is all a branch is: a label that follows your work.',
        },
        {
          type: 'p',
          text: 'Making a branch is instant and costs nothing: Git does not copy your files. It writes one new label.',
        },
        { type: 'h', text: 'Why use branches' },
        {
          type: 'list',
          items: [
            'Try a risky idea while `main` stays working.',
            'Work on two things at once and switch between them.',
            'Throw an experiment away by deleting its branch.',
          ],
        },
        { type: 'h', text: 'Create and list' },
        {
          type: 'p',
          text: '`git branch <name>` creates a branch at the commit you are on. It does **not** move you onto it: use [git switch](switching) for that. Plain `git branch` lists all branches and stars the current one.',
        },
        {
          type: 'example',
          example: 'create',
          caption:
            'dessert points at the same commit as main. The star shows you are still on main.',
        },
        { type: 'h', text: 'Histories that split' },
        {
          type: 'p',
          text: 'Once both branches get new commits, the history forks. Each branch only sees its own commits since the split.',
        },
        {
          type: 'example',
          example: 'split',
          caption: 'dessert.txt exists only on dessert; the cheese exists only on main.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Later, `git merge` brings split branches back together. It arrives in World 3.',
        },
        { type: 'h', text: 'Delete a branch' },
        {
          type: 'p',
          text: '`git branch -d <name>` deletes a branch, but only if its commits are safe somewhere else (part of the branch you are on). If they are not, Git refuses. `-D` deletes anyway.',
        },
        {
          type: 'example',
          example: 'delete',
          caption:
            'old-idea has nothing new, so -d works. experiment has an unmerged commit: -d refuses, -D forces it.',
        },
        { type: 'h', text: 'Naming branches' },
        {
          type: 'list',
          items: [
            'Short and descriptive: `login-page`, `fix-typo`.',
            'No spaces; use `-` between words.',
            'Lowercase is easiest to type.',
          ],
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Creating a branch and forgetting to switch to it. Your next commit then lands on the old branch. `git switch -c <name>` creates and switches in one step.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`-D` on a branch with unmerged commits makes them hard to find again. Use it only when you really want the work gone.',
        },
      ],
    },
    ka: {
      title: 'ბრანჩები',
      summary:
        'ბრანჩი მოძრავი სახელია, რომელიც კომიტზე მიუთითებს. ბრანჩებით რამდენიმე იდეაზე პარალელურად მუშაობ ისე, რომ ისინი ერთმანეთს ხელს არ უშლიან.',
      body: [
        { type: 'h', text: 'რა არის' },
        {
          type: 'p',
          text: '**ბრანჩი** მხოლოდ სახელია, მაგალითად, `main` ან `dessert`, რომელიც ერთ [კომიტზეა](commits) მიმაგრებული. როცა ბრანჩზე აკომიტებ, სახელი ახალ კომიტზე გადადის. ბრანჩი სულ ესაა: იარლიყი, რომელიც შენს სამუშაოს მისდევს.',
        },
        {
          type: 'p',
          text: 'ბრანჩი მყისიერად იქმნება და თითქმის არაფერს ხარჯავს: Git ფაილებს არ აკოპირებს. ის ერთ ახალ იარლიყს წერს.',
        },
        { type: 'h', text: 'რატომ გამოვიყენოთ ბრანჩები' },
        {
          type: 'list',
          items: [
            'სცადე სარისკო იდეა, სანამ `main` გამართული რჩება.',
            'იმუშავე ორ რამეზე ერთდროულად და მათ შორის გადაერთე.',
            'ექსპერიმენტი მისი ბრანჩის წაშლით მოიშორე.',
          ],
        },
        { type: 'h', text: 'შექმნა და სია' },
        {
          type: 'p',
          text: '`git branch <name>` ბრანჩს იმ კომიტზე ქმნის, რომელზეც ხარ. ის მასზე **არ** გადაგიყვანს: ამისთვის [git switch](switching) გამოიყენე. უბრალო `git branch` ყველა ბრანჩს ჩამოთვლის და მიმდინარეს ვარსკვლავით აღნიშნავს.',
        },
        {
          type: 'example',
          example: 'create',
          caption:
            'dessert იმავე კომიტზე მიუთითებს, რომელზეც main. ვარსკვლავი გიჩვენებს, რომ ისევ main-ზე ხარ.',
        },
        { type: 'h', text: 'ისტორია, რომელიც იყოფა' },
        {
          type: 'p',
          text: 'როგორც კი ორივე ბრანჩს ახალი კომიტები დაემატება, ისტორია ორად იყოფა. გაყოფის შემდეგ თითოეული ბრანჩი მხოლოდ თავის კომიტებს ხედავს.',
        },
        {
          type: 'example',
          example: 'split',
          caption: 'dessert.txt მხოლოდ dessert-ზე არსებობს; ყველი მხოლოდ main-ზე.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'მოგვიანებით `git merge` გაყოფილ ბრანჩებს ისევ აერთიანებს. ის მესამე სამყაროში გამოჩნდება.',
        },
        { type: 'h', text: 'ბრანჩის წაშლა' },
        {
          type: 'p',
          text: '`git branch -d <name>` ბრანჩს შლის, მაგრამ მხოლოდ მაშინ, თუ მისი კომიტები სხვაგანაც დაცულია (იმ ბრანჩის ნაწილია, რომელზეც ხარ). თუ არა, Git უარს ამბობს. `-D` მაინც შლის.',
        },
        {
          type: 'example',
          example: 'delete',
          caption:
            'old-idea-ს ახალი არაფერი აქვს, ამიტომ -d მუშაობს. experiment-ს შეურწყმელი კომიტი აქვს: -d უარს ამბობს, -D იძულებით შლის.',
        },
        { type: 'h', text: 'ბრანჩის სახელი' },
        {
          type: 'list',
          items: [
            'მოკლე და გასაგები: `login-page`, `fix-typo`.',
            'ჰარის გარეშე; სიტყვებს შორის `-` გამოიყენე.',
            'პატარა ლათინური ასოებით აკრეფა ყველაზე მარტივია.',
          ],
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'ბრანჩს ქმნი და მასზე გადართვა გავიწყდება. შემდეგი კომიტი მაშინ ძველ ბრანჩზე მოხვდება. `git switch -c <name>` ერთი ნაბიჯით ქმნის და გადართავს.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'თუ `-D`-ით წაშლი ბრანჩს, რომელსაც შეურწყმელი კომიტები აქვს, მათ პოვნა ძალიან გაგიჭირდება. გამოიყენე მხოლოდ მაშინ, როცა ამ სამუშაოს მოშორება ნამდვილად გინდა.',
        },
      ],
    },
  },
};
