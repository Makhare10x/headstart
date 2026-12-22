import type { Concept } from '../types';

const SETUP = [
  'git init',
  'git add pizza.txt',
  'git commit -m "Add pizza"',
  'echo "- cheese" >> pizza.txt',
  'git commit -am "Add cheese"',
  'echo "- pineapple" >> pizza.txt',
  'git commit -am "Add pineapple"',
];

export const head: Concept = {
  slug: 'head',
  world: 2,
  commands: ['HEAD', 'HEAD~2', 'main^', 'git switch --detach <commit>', 'git checkout <commit>'],
  levels: ['0.3', '2.3', '2.4'],
  related: ['switching', 'branches', 'history'],
  examples: {
    where: {
      files: { 'pizza.txt': 'Pizza\n' },
      setup: SETUP,
      commands: ['git log --oneline', 'git status'],
    },
    detach: {
      files: { 'pizza.txt': 'Pizza\n' },
      setup: SETUP,
      commands: ['git switch --detach HEAD~1', 'git status', 'cat pizza.txt'],
      graph: true,
    },
    rescue: {
      files: { 'pizza.txt': 'Pizza\n' },
      setup: SETUP,
      commands: [
        'git checkout HEAD~1',
        'echo "- olives" >> pizza.txt',
        'git commit -am "Add olives"',
        'git switch -c classic',
        'git log --oneline --graph --all',
      ],
      graph: true,
    },
  },
  text: {
    en: {
      title: 'HEAD and detached HEAD',
      summary:
        'HEAD is Git\'s "you are here" marker. It usually points at a branch; when it points straight at a commit, HEAD is detached and you are visiting the past.',
      body: [
        { type: 'h', text: 'What HEAD is' },
        {
          type: 'p',
          text: '**HEAD** answers "where am I?". Normally it points at a [branch](branches), and the branch points at a commit. `HEAD -> main` in the log means exactly that: HEAD is on main.',
        },
        {
          type: 'p',
          text: 'When you commit, the branch HEAD is on moves forward to the new commit, and HEAD comes along with it.',
        },
        {
          type: 'example',
          example: 'where',
          caption: 'HEAD is on main, which points at "Add pineapple".',
        },
        { type: 'h', text: 'Naming commits relative to HEAD' },
        {
          type: 'p',
          text: 'Instead of copying hashes, you can count back from any commit or branch name:',
        },
        {
          type: 'table',
          head: ['Name', 'Means'],
          rows: [
            ['`HEAD`', 'The commit you are on'],
            ['`HEAD~1` or `HEAD^`', 'Its parent: one commit back'],
            ['`HEAD~2`', 'Two commits back'],
            ['`main~3`', 'Three commits back from where main points'],
          ],
        },
        {
          type: 'p',
          text: 'These names work everywhere a commit is expected: `git diff HEAD~1 HEAD`, `git restore --source=HEAD~2 file.txt`, `git switch --detach main^`.',
        },
        { type: 'h', text: 'Detached HEAD: visiting the past' },
        {
          type: 'p',
          text: '`git switch --detach <commit>` (or the older `git checkout <commit>`) moves HEAD straight onto a commit, not onto a branch. That is called **detached HEAD**. Your files become exactly as they were in that commit.',
        },
        {
          type: 'example',
          example: 'detach',
          caption:
            'Back before the pineapple. HEAD now points at a commit, and main stays where it was.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Detached HEAD is not an error. It is a safe way to look around old versions. To come back, switch to a branch: `git switch main`.',
        },
        { type: 'h', text: 'Keeping work made in the past' },
        {
          type: 'p',
          text: 'You can commit while detached, but no branch follows those commits. If you switch away, they are hard to find again. To keep them, create a branch right there with `git switch -c <name>`.',
        },
        {
          type: 'example',
          example: 'rescue',
          caption:
            'Go back, add olives instead of pineapple, and keep that version on a new branch called classic.',
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Making commits while detached and then switching to main. The commits are left behind with no branch. Create a branch before you leave.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`HEAD~1` on the very first commit fails: it has no parent.',
        },
      ],
    },
    ka: {
      title: 'HEAD და მოწყვეტილი HEAD (detached HEAD)',
      summary:
        'HEAD Git-ის ნიშანია „შენ აქ ხარ“. ჩვეულებრივ ის ბრანჩზე მიუთითებს; როცა პირდაპირ კომიტზე მიუთითებს, HEAD მოწყვეტილია (detached HEAD) და წარსულს სტუმრობ.',
      body: [
        { type: 'h', text: 'რა არის HEAD' },
        {
          type: 'p',
          text: '**HEAD** პასუხობს კითხვას: „სად ვარ?“. ჩვეულებრივ ის [ბრანჩზე](branches) მიუთითებს, ბრანჩი კი კომიტზე. ლოგში `HEAD -> main` სწორედ ამას ნიშნავს: HEAD main-ზეა.',
        },
        {
          type: 'p',
          text: 'როცა აკომიტებ, ბრანჩი, რომელზეც HEAD არის, ახალ კომიტზე გადადის და HEAD-იც მას მიჰყვება.',
        },
        {
          type: 'example',
          example: 'where',
          caption: 'HEAD main-ზეა, main კი „Add pineapple“-ზე მიუთითებს.',
        },
        { type: 'h', text: 'კომიტების სახელები HEAD-ის მიმართ' },
        {
          type: 'p',
          text: 'ჰეშების (hash) კოპირების ნაცვლად შეგიძლია ნებისმიერი კომიტიდან ან ბრანჩის სახელიდან უკან დათვალო:',
        },
        {
          type: 'table',
          head: ['სახელი', 'ნიშნავს'],
          rows: [
            ['`HEAD`', 'კომიტი, რომელზეც ხარ'],
            ['`HEAD~1` ან `HEAD^`', 'მისი მშობელი: ერთი კომიტით უკან'],
            ['`HEAD~2`', 'ორი კომიტით უკან'],
            ['`main~3`', 'სამი კომიტით უკან იქიდან, სადაც main მიუთითებს'],
          ],
        },
        {
          type: 'p',
          text: 'ეს სახელები ყველგან მუშაობს, სადაც კომიტი მოითხოვება: `git diff HEAD~1 HEAD`, `git restore --source=HEAD~2 file.txt`, `git switch --detach main^`.',
        },
        { type: 'h', text: 'მოწყვეტილი HEAD: წარსულში სტუმრად' },
        {
          type: 'p',
          text: '`git switch --detach <commit>` (ან ძველი `git checkout <commit>`) HEAD-ს პირდაპირ კომიტზე გადაიყვანს და არა ბრანჩზე. ამას **მოწყვეტილი HEAD** (detached HEAD) ჰქვია. შენი ფაილები ზუსტად ისეთი ხდება, როგორიც იმ კომიტში იყო.',
        },
        {
          type: 'example',
          example: 'detach',
          caption:
            'ანანასამდე დავბრუნდით. HEAD ახლა კომიტზე მიუთითებს, main კი თავის ადგილზე რჩება.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'მოწყვეტილი HEAD შეცდომა არ არის. ეს ძველი ვერსიების დათვალიერების უსაფრთხო გზაა. დასაბრუნებლად ბრანჩზე გადაერთე: `git switch main`.',
        },
        { type: 'h', text: 'წარსულში გაკეთებული სამუშაოს შენახვა' },
        {
          type: 'p',
          text: 'მოწყვეტილ მდგომარეობაშიც შეგიძლია დააკომიტო, მაგრამ ამ კომიტებს არცერთი ბრანჩი არ მისდევს. თუ სხვაგან გადაერთვები, მათ ძნელად იპოვი. შესანახად იქვე შექმენი ბრანჩი: `git switch -c <name>`.',
        },
        {
          type: 'example',
          example: 'rescue',
          caption:
            'დაბრუნდი უკან, ანანასის ნაცვლად ზეთისხილი დაამატე და ეს ვერსია ახალ ბრანჩზე, სახელად classic, შეინახე.',
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'მოწყვეტილ მდგომარეობაში აკომიტებ და მერე main-ზე გადაერთვები. კომიტები ბრანჩის გარეშე რჩება. წასვლამდე ბრანჩი შექმენი.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: '`HEAD~1` სულ პირველ კომიტზე არ მუშაობს: მას მშობელი არ ჰყავს.',
        },
      ],
    },
  },
};
