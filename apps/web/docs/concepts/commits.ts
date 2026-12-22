import type { Concept } from '../types';

export const commits: Concept = {
  slug: 'commits',
  world: 1,
  commands: ['git commit -m "..."', 'git commit -am "..."', 'git commit --amend'],
  levels: ['0.2', '1.3'],
  related: ['staging', 'history', 'three-areas'],
  examples: {
    first: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: ['git init'],
      commands: ['git add recipe.txt', 'git commit -m "Add khachapuri recipe"', 'git status'],
      graph: true,
    },
    am: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'],
      commands: [
        'echo "- cheese" >> recipe.txt',
        'git commit -am "Add cheese"',
        'git log --oneline',
      ],
    },
    nothing: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"'],
      commands: [{ cmd: 'git commit -m "Again"', fails: true }],
    },
    amend: {
      files: { 'recipe.txt': 'Khachapuri\n' },
      setup: [
        'git init',
        'git add recipe.txt',
        'git commit -m "Add recipe"',
        'echo "- chese" >> recipe.txt',
      ],
      commands: [
        'git commit -am "Add chese"',
        'git commit --amend -m "Add cheese"',
        'git log --oneline',
      ],
    },
  },
  text: {
    en: {
      title: 'Commits',
      summary:
        'A commit is a saved snapshot of your project, with a message that says what changed. Commits form the history you can always return to.',
      body: [
        { type: 'h', text: 'What it is' },
        {
          type: 'p',
          text: 'A **commit** saves everything in the [staging area](staging) as one snapshot. Each commit records:',
        },
        {
          type: 'list',
          items: [
            'the full contents of every tracked file at that moment;',
            'a **message** you write, describing the change;',
            'the author and the time;',
            'its **parent**: the commit that came just before it.',
          ],
        },
        {
          type: 'p',
          text: 'Because each commit points to its parent, commits form a chain: the [history](history). Git never changes a commit once it is made.',
        },
        { type: 'h', text: "The hash: a commit's name" },
        {
          type: 'p',
          text: "Every commit gets an id like `a2ab65f`. It is the start of a 40-character **hash** that Git computes from the commit's contents. Use it to point at a commit in commands; the first 7 characters are usually enough.",
        },
        { type: 'h', text: 'Make a commit' },
        {
          type: 'p',
          text: '`git commit -m "message"` saves what is staged. The first commit in a repository is marked `root-commit`: it has no parent.',
        },
        {
          type: 'example',
          example: 'first',
          caption: 'The first commit. After it, the working directory is clean.',
        },
        { type: 'h', text: 'Writing a good message' },
        {
          type: 'list',
          items: [
            'Say what the commit does, as an order: "Add cheese", not "added stuff".',
            'Keep the first line short, under about 50 characters.',
            'One idea per commit. Two ideas? Two commits.',
          ],
        },
        { type: 'h', text: 'Stage and commit in one step' },
        {
          type: 'p',
          text: '`git commit -am "message"` stages every change to files Git already tracks, then commits. It skips new, untracked files: those still need `git add`.',
        },
        {
          type: 'example',
          example: 'am',
          caption: 'The edit to recipe.txt is staged and saved in one command.',
        },
        { type: 'h', text: 'Fix the last commit' },
        {
          type: 'p',
          text: '`git commit --amend` replaces the latest commit with a new one: a new message, plus anything you have staged. The new commit takes the place of the old one, with a new hash.',
        },
        {
          type: 'example',
          example: 'amend',
          caption: 'The typo in the message is fixed; the history still has two commits.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'Only amend commits that nobody else has yet. Changing shared history confuses everyone who already has the old commit.',
        },
        { type: 'h', text: 'Common mistakes' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Committing with nothing staged does nothing. Stage your changes first.',
        },
        { type: 'example', example: 'nothing', caption: 'Nothing changed since the last commit.' },
        {
          type: 'note',
          tone: 'warn',
          text: 'Forgetting `-m` opens a text editor in real Git. In HEADstart, always give the message with `-m`.',
        },
      ],
    },
    ka: {
      title: 'კომიტები',
      summary:
        'კომიტი შენი პროექტის შენახული ანაბეჭდია (snapshot), მესიჯით, რომელიც ამბობს, რა შეიცვალა. კომიტებისგან შედგება ისტორია, რომელსაც ყოველთვის შეგიძლია დაუბრუნდე.',
      body: [
        { type: 'h', text: 'რა არის' },
        {
          type: 'p',
          text: '**კომიტი** [მოსამზადებელ არეში](staging) არსებულ ყველაფერს ერთ ანაბეჭდად (snapshot) ინახავს. ყოველი კომიტი იმახსოვრებს:',
        },
        {
          type: 'list',
          items: [
            'ყველა თვალყურდევნებული ფაილის სრულ შიგთავსს იმ მომენტში;',
            '**მესიჯს**, რომელსაც შენ წერ და რომელიც ცვლილებას აღწერს;',
            'ავტორსა და დროს;',
            'თავის **მშობელს**: კომიტს, რომელიც უშუალოდ მის წინ იყო.',
          ],
        },
        {
          type: 'p',
          text: 'რადგან ყოველი კომიტი თავის მშობელზე მიუთითებს, კომიტები ჯაჭვს ქმნის: ეს [ისტორიაა](history). შექმნილ კომიტს Git აღარასოდეს ცვლის.',
        },
        { type: 'h', text: 'ჰეში (hash): კომიტის სახელი' },
        {
          type: 'p',
          text: 'ყოველ კომიტს აქვს იდენტიფიკატორი, მაგალითად, `a2ab65f`. ეს 40-სიმბოლოიანი **ჰეშის** დასაწყისია, რომელსაც Git კომიტის შიგთავსიდან ითვლის. ბრძანებებში კომიტზე მისათითებლად გამოიყენე; ჩვეულებრივ პირველი 7 სიმბოლოც საკმარისია.',
        },
        { type: 'h', text: 'კომიტის შექმნა' },
        {
          type: 'p',
          text: '`git commit -m "message"` მომზადებულ ცვლილებებს ინახავს. რეპოზიტორის პირველ კომიტს `root-commit` აწერია: მას მშობელი არ ჰყავს.',
        },
        {
          type: 'example',
          example: 'first',
          caption: 'პირველი კომიტი. მის შემდეგ სამუშაო საქაღალდე სუფთაა.',
        },
        { type: 'h', text: 'როგორ დავწეროთ კარგი მესიჯი' },
        {
          type: 'list',
          items: [
            'თქვი, რას აკეთებს კომიტი, ბრძანებითი ფორმით: „Add cheese“ და არა „added stuff“.',
            'პირველი ხაზი მოკლე იყოს, დაახლოებით 50 სიმბოლომდე.',
            'ერთი კომიტი, ერთი იდეა. ორი იდეა? ორი კომიტი. მესიჯებს ხშირად ინგლისურად წერენ.',
          ],
        },
        { type: 'h', text: 'მომზადება და კომიტი ერთ ნაბიჯად' },
        {
          type: 'p',
          text: '`git commit -am "message"` ამზადებს ყველა ცვლილებას იმ ფაილებში, რომლებსაც Git უკვე იცნობს, და მერე აკომიტებს. ახალ, უცნობ ფაილებს გამოტოვებს: მათ ისევ `git add` სჭირდება.',
        },
        {
          type: 'example',
          example: 'am',
          caption: 'recipe.txt-ის შესწორება ერთი ბრძანებით მომზადდა და შეინახა.',
        },
        { type: 'h', text: 'ბოლო კომიტის გასწორება' },
        {
          type: 'p',
          text: '`git commit --amend` ბოლო კომიტს ახლით ცვლის: ახალი მესიჯით და ყველაფრით, რაც მოამზადე. ახალი კომიტი ძველის ადგილს იკავებს და ახალ ჰეშს იღებს.',
        },
        {
          type: 'example',
          example: 'amend',
          caption: 'მესიჯში შეცდომა გასწორდა; ისტორიაში ისევ ორი კომიტია.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'მხოლოდ ის კომიტები შეცვალე, რომლებიც სხვას ჯერ არ აქვს. გაზიარებული ისტორიის შეცვლა აბნევს ყველას, ვისაც ძველი კომიტი უკვე აქვს.',
        },
        { type: 'h', text: 'ხშირი შეცდომები' },
        {
          type: 'note',
          tone: 'warn',
          text: 'თუ არაფერია მომზადებული, კომიტი არაფერს აკეთებს. ჯერ ცვლილებები მოამზადე.',
        },
        { type: 'example', example: 'nothing', caption: 'ბოლო კომიტის შემდეგ არაფერი შეცვლილა.' },
        {
          type: 'note',
          tone: 'warn',
          text: 'თუ `-m`-ს დაგავიწყდება, ნამდვილი Git ტექსტურ რედაქტორს გახსნის. HEADstart-ში მესიჯი ყოველთვის `-m`-ით მიუთითე.',
        },
      ],
    },
  },
};
