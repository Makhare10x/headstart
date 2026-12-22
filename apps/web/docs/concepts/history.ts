import type { Concept } from '../types';

const RECIPE_SETUP = [
  'git init',
  'git add recipe.txt',
  'git commit -m "Add recipe"',
  'echo "- cheese" >> recipe.txt',
  'git commit -am "Add cheese"',
  'echo "- egg" >> recipe.txt',
  'git commit -am "Add egg"',
];

export const history: Concept = {
  slug: 'history',
  world: 1,
  commands: ['git log', 'git log --oneline', 'git log --graph --all', 'git log -n 2'],
  levels: ['1.4', '2.3'],
  related: ['commits', 'branches', 'head'],
  examples: {
    full: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: RECIPE_SETUP.slice(0, 5),
      commands: ['git log'],
    },
    oneline: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: RECIPE_SETUP,
      commands: ['git log --oneline', 'git log --oneline -n 1'],
    },
    graph: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: [
        ...RECIPE_SETUP.slice(0, 3),
        'git switch -c sauce',
        'echo "Tomato" > sauce.txt',
        'git add sauce.txt',
        'git commit -m "Add sauce"',
        'git switch main',
        'echo "- egg" >> recipe.txt',
        'git commit -am "Add egg"',
      ],
      commands: ['git log --oneline', 'git log --oneline --graph --all'],
      graph: true,
    },
  },
  text: {
    en: {
      title: 'History',
      summary:
        'git log shows the commits that led to where you are now, newest first. With --oneline and --graph it becomes a map of the whole project.',
      body: [
        { type: 'h', text: 'What it is' },
        {
          type: 'p',
          text: 'The **history** is the chain of [commits](commits): each one points back to its parent. `git log` walks that chain backwards from the commit you are on and prints each one.',
        },
        { type: 'h', text: 'The full log' },
        {
          type: 'p',
          text: "Plain `git log` shows each commit's full hash, author, date and message. `(HEAD -> main)` marks where you are: see [HEAD](head).",
        },
        {
          type: 'example',
          example: 'full',
          caption: 'Newest first. The bottom commit is the first one ever made.',
        },
        { type: 'h', text: 'One line per commit' },
        {
          type: 'p',
          text: "`git log --oneline` prints the short hash and the first line of the message. It is the quickest way to find a commit's hash. Add `-n <number>` to show only the newest few.",
        },
        {
          type: 'example',
          example: 'oneline',
          caption: 'Three commits, then only the newest one.',
        },
        { type: 'h', text: 'The graph of every branch' },
        {
          type: 'p',
          text: 'By default `git log` only shows commits reachable from where you are. Commits on other [branches](branches) are hidden. Two options fix that:',
        },
        {
          type: 'table',
          head: ['Option', 'What it does'],
          rows: [
            ['`--all`', 'Starts from every branch, not only the current one'],
            ['`--graph`', 'Draws lines on the left, showing how branches split and join'],
            ['`--oneline`', 'One short line per commit'],
          ],
        },
        {
          type: 'example',
          example: 'graph',
          caption:
            'Plain git log misses "Add sauce". With --graph --all, the sauce branch appears beside main.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Remember the trio `git log --oneline --graph --all`. Whenever you feel lost, it shows the whole map.',
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: '"My commit is gone!" Usually it is on another branch, or you went back in time. Look with `--all` before you panic.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'In real Git a long log opens in a pager: press `q` to quit it. HEADstart prints the whole log at once.',
        },
      ],
    },
    ka: {
      title: 'ისტორია',
      summary:
        'git log გიჩვენებს კომიტებს, რომლებმაც აქამდე მოგიყვანა, უახლესიდან დაწყებული. --oneline-ითა და --graph-ით ის მთელი პროექტის რუკად იქცევა.',
      body: [
        { type: 'h', text: 'რა არის' },
        {
          type: 'p',
          text: '**ისტორია** [კომიტების](commits) ჯაჭვია: თითოეული თავის მშობელზე მიუთითებს. `git log` ამ ჯაჭვს უკუღმა გადის, იმ კომიტიდან, რომელზეც ახლა ხარ, და თითოეულს ბეჭდავს.',
        },
        { type: 'h', text: 'სრული ლოგი' },
        {
          type: 'p',
          text: 'უბრალო `git log` თითო კომიტის სრულ ჰეშს (hash), ავტორს, თარიღსა და მესიჯს აჩვენებს. `(HEAD -> main)` აღნიშნავს, სად ხარ: იხილე [HEAD](head).',
        },
        {
          type: 'example',
          example: 'full',
          caption: 'უახლესი ზემოთაა. ყველაზე ქვედა კომიტი სულ პირველია.',
        },
        { type: 'h', text: 'ერთი ხაზი თითო კომიტზე' },
        {
          type: 'p',
          text: '`git log --oneline` ბეჭდავს მოკლე ჰეშს და მესიჯის პირველ ხაზს. ეს კომიტის ჰეშის პოვნის ყველაზე სწრაფი გზაა. დაამატე `-n <number>`, თუ მხოლოდ ბოლო რამდენიმე გინდა.',
        },
        { type: 'example', example: 'oneline', caption: 'სამი კომიტი, მერე მხოლოდ უახლესი.' },
        { type: 'h', text: 'ყველა ბრანჩის გრაფი' },
        {
          type: 'p',
          text: 'ჩვეულებრივ `git log` მხოლოდ იმ კომიტებს აჩვენებს, რომლებამდეც შენი ადგილიდან უკან სვლით მიხვალ. სხვა [ბრანჩების](branches) კომიტები დამალულია. ამას ორი პარამეტრი შველის:',
        },
        {
          type: 'table',
          head: ['პარამეტრი', 'რას აკეთებს'],
          rows: [
            ['`--all`', 'იწყებს ყველა ბრანჩიდან და არა მხოლოდ მიმდინარედან'],
            ['`--graph`', 'მარცხნივ ხაზებს ხატავს და აჩვენებს, როგორ იყოფა და ერთდება ბრანჩები'],
            ['`--oneline`', 'თითო კომიტზე ერთი მოკლე ხაზი'],
          ],
        },
        {
          type: 'example',
          example: 'graph',
          caption:
            'უბრალო git log-ს „Add sauce“ გამორჩება. --graph --all-ით sauce ბრანჩი main-ის გვერდით ჩანს.',
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'დაიმახსოვრე `git log --oneline --graph --all`. როცა დაიბნევი, ის მთელ რუკას გაჩვენებს.',
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: '„ჩემი კომიტი გაქრა!“ ჩვეულებრივ ის სხვა ბრანჩზეა, ან დროში უკან დაბრუნდი. პანიკამდე `--all`-ით შეამოწმე.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ნამდვილ Git-ში გრძელი ლოგი ცალკე ფანჯარაში იხსნება: გამოსასვლელად `q`-ს დააჭირე. HEADstart მთელ ლოგს ერთბაშად ბეჭდავს.',
        },
      ],
    },
  },
};
