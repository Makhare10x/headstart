import type { CommandDoc } from '../types';

const FILES = { 'recipe.txt': 'Khachapuri\n- cheese\n', 'src/app.js': 'console.log("hi")\n' };

export const ls: CommandDoc = {
  slug: 'ls',
  name: 'ls',
  group: 'shell',
  forms: [
    {
      syntax: 'ls',
      text: {
        en: 'List the files and folders here.',
        ka: 'აქ არსებულ ფაილებსა და საქაღალდეებს ჩამოთვლის.',
      },
    },
    {
      syntax: 'ls <folder>',
      text: { en: 'List what is inside a folder.', ka: 'ჩამოთვლის, რა არის საქაღალდის შიგნით.' },
    },
  ],
  options: [
    {
      flag: '-a, -A',
      text: {
        en: 'Also show hidden entries, like the `.git` folder.',
        ka: 'დამალულ ელემენტებსაც აჩვენებს, მაგალითად, `.git` საქაღალდეს.',
      },
    },
    {
      flag: '-l',
      text: {
        en: 'Accepted, but prints the same short list.',
        ka: 'მუშაობს, მაგრამ იმავე მოკლე სიას ბეჭდავს.',
      },
    },
  ],
  concepts: ['terminal', 'repository'],
  examples: {
    basic: { files: FILES, setup: ['git init'], commands: ['ls', 'ls src', 'ls -a'] },
  },
  text: {
    en: {
      summary: 'Lists files and folders. Folders end with a slash.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'The project, the src folder, then hidden entries too.',
        },
      ],
    },
    ka: {
      summary: 'ფაილებსა და საქაღალდეებს ჩამოთვლის. საქაღალდეები დახრილი ხაზით მთავრდება.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'პროექტი, src საქაღალდე და მერე დამალული ელემენტებიც.',
        },
      ],
    },
  },
};

export const cat: CommandDoc = {
  slug: 'cat',
  name: 'cat',
  group: 'shell',
  forms: [
    {
      syntax: 'cat <file>...',
      text: { en: 'Print the contents of files.', ka: 'ფაილების შიგთავსს ბეჭდავს.' },
    },
  ],
  options: [],
  concepts: ['terminal', 'three-areas'],
  examples: {
    basic: { files: FILES, commands: ['cat recipe.txt'] },
  },
  text: {
    en: {
      summary: 'Shows what is inside a file.',
      body: [{ type: 'example', example: 'basic', caption: 'The whole recipe, line by line.' }],
    },
    ka: {
      summary: 'გიჩვენებს, რა წერია ფაილში.',
      body: [{ type: 'example', example: 'basic', caption: 'მთელი რეცეპტი, ხაზ-ხაზ.' }],
    },
  },
};

export const echo: CommandDoc = {
  slug: 'echo',
  name: 'echo',
  group: 'shell',
  forms: [
    {
      syntax: 'echo "<text>"',
      text: { en: 'Print the text.', ka: 'ტექსტს ბეჭდავს.' },
    },
    {
      syntax: 'echo "<text>" > <file>',
      text: {
        en: 'Write the text into a file, replacing what was there. Creates the file if needed.',
        ka: 'ტექსტს ფაილში წერს და იქ არსებულს ცვლის. საჭიროების შემთხვევაში ფაილს ქმნის.',
      },
    },
    {
      syntax: 'echo "<text>" >> <file>',
      text: {
        en: 'Add the text as a new line at the end of a file.',
        ka: 'ტექსტს ფაილის ბოლოს ახალ ხაზად ამატებს.',
      },
    },
  ],
  options: [],
  concepts: ['terminal', 'three-areas'],
  examples: {
    write: {
      commands: [
        'echo "Khachapuri" > recipe.txt',
        'echo "- cheese" >> recipe.txt',
        'cat recipe.txt',
        'echo "Lobio" > recipe.txt',
        'cat recipe.txt',
      ],
    },
  },
  text: {
    en: {
      summary:
        'Prints text, or writes it into a file. In HEADstart this is how you change files from the terminal.',
      body: [
        {
          type: 'example',
          example: 'write',
          caption: '>> adds a line; > replaces the whole file.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'One `>` wipes the file first. Use `>>` when you want to keep what is already there.',
        },
      ],
    },
    ka: {
      summary: 'ტექსტს ბეჭდავს ან ფაილში წერს. HEADstart-ში ასე ცვლი ფაილებს ტერმინალიდან.',
      body: [
        {
          type: 'example',
          example: 'write',
          caption: '>> ხაზს ამატებს; > მთელ ფაილს ცვლის.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ერთი `>` ფაილს ჯერ ასუფთავებს. თუ არსებულის შენარჩუნება გინდა, `>>` გამოიყენე.',
        },
      ],
    },
  },
};

export const touch: CommandDoc = {
  slug: 'touch',
  name: 'touch',
  group: 'shell',
  forms: [
    {
      syntax: 'touch <file>...',
      text: {
        en: 'Create empty files. Existing files are left as they are.',
        ka: 'ცარიელ ფაილებს ქმნის. არსებულ ფაილებს არ ეხება.',
      },
    },
  ],
  options: [],
  concepts: ['terminal', 'three-areas'],
  examples: {
    basic: { commands: ['touch notes.txt src/app.js', 'ls', 'ls src'] },
  },
  text: {
    en: {
      summary: 'Creates new, empty files, and any folders they need.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'Two empty files; the src folder appears with them.',
        },
      ],
    },
    ka: {
      summary: 'ახალ, ცარიელ ფაილებს ქმნის და საჭირო საქაღალდეებსაც.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'ორი ცარიელი ფაილი; მათთან ერთად src საქაღალდეც გაჩნდა.',
        },
      ],
    },
  },
};

export const rm: CommandDoc = {
  slug: 'rm',
  name: 'rm',
  group: 'shell',
  forms: [
    {
      syntax: 'rm <file>...',
      text: { en: 'Delete files.', ka: 'ფაილებს შლის.' },
    },
    {
      syntax: 'rm -r <folder>',
      text: {
        en: 'Delete a folder and everything in it.',
        ka: 'საქაღალდეს და მის მთელ შიგთავსს შლის.',
      },
    },
  ],
  options: [
    {
      flag: '-r, -R',
      text: {
        en: 'Delete folders too, with all their contents.',
        ka: 'საქაღალდეებსაც შლის, მთელი შიგთავსით.',
      },
    },
    {
      flag: '-f',
      text: {
        en: 'No error when a file does not exist.',
        ka: 'შეცდომას არ აჩვენებს, როცა ფაილი არ არსებობს.',
      },
    },
  ],
  concepts: ['terminal', 'undo'],
  examples: {
    tracked: {
      files: FILES,
      setup: ['git init', 'git add .', 'git commit -m "Start"'],
      commands: ['rm recipe.txt', 'git status -s', 'git restore recipe.txt', 'ls'],
    },
  },
  text: {
    en: {
      summary:
        'Deletes files from the working directory. Git sees the deletion as a change you can stage or undo.',
      body: [
        {
          type: 'example',
          example: 'tracked',
          caption: 'A committed file is never truly lost: git restore brings it back.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'A file that was never committed is gone for good once you delete it.',
        },
      ],
    },
    ka: {
      summary:
        'ფაილებს სამუშაო საქაღალდიდან შლის. Git წაშლას ცვლილებად ხედავს, რომელიც შეგიძლია მოამზადო ან გააუქმო.',
      body: [
        {
          type: 'example',
          example: 'tracked',
          caption: 'დაკომიტებული ფაილი ნამდვილად არასოდეს იკარგება: git restore მას აბრუნებს.',
        },
        {
          type: 'note',
          tone: 'warn',
          text: 'ფაილი, რომელიც არასოდეს დაკომიტებულა, წაშლის შემდეგ სამუდამოდ ქრება.',
        },
      ],
    },
  },
};

export const pwd: CommandDoc = {
  slug: 'pwd',
  name: 'pwd',
  group: 'shell',
  forms: [
    {
      syntax: 'pwd',
      text: { en: 'Print the current folder.', ka: 'მიმდინარე საქაღალდეს ბეჭდავს.' },
    },
  ],
  options: [],
  concepts: ['terminal', 'repository'],
  examples: { basic: { commands: ['pwd'] } },
  text: {
    en: {
      summary: 'Prints where you are: "print working directory".',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'In HEADstart you always work in the project folder.',
        },
      ],
    },
    ka: {
      summary: 'ბეჭდავს, სად ხარ: „print working directory“, ანუ სამუშაო საქაღალდის დაბეჭდვა.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'HEADstart-ში ყოველთვის პროექტის საქაღალდეში მუშაობ.',
        },
      ],
    },
  },
};

export const clear: CommandDoc = {
  slug: 'clear',
  name: 'clear',
  group: 'shell',
  forms: [
    {
      syntax: 'clear',
      text: { en: 'Empty the terminal screen.', ka: 'ტერმინალის ეკრანს ასუფთავებს.' },
    },
  ],
  options: [],
  concepts: ['terminal'],
  examples: {},
  text: {
    en: {
      summary: 'Clears the terminal screen. Your files and repository do not change.',
      body: [
        {
          type: 'note',
          tone: 'tip',
          text: 'Press the up arrow to bring back commands you typed earlier, even after `clear`.',
        },
      ],
    },
    ka: {
      summary: 'ტერმინალის ეკრანს ასუფთავებს. შენი ფაილები და რეპოზიტორი არ იცვლება.',
      body: [
        {
          type: 'note',
          tone: 'tip',
          text: 'ზემოთ ისარს დააჭირე, რომ ადრე აკრეფილი ბრძანებები დააბრუნო, `clear`-ის შემდეგაც.',
        },
      ],
    },
  },
};

export const help: CommandDoc = {
  slug: 'help',
  name: 'help',
  group: 'shell',
  forms: [
    {
      syntax: 'help',
      text: {
        en: 'List every command the HEADstart terminal understands.',
        ka: 'ჩამოთვლის ყველა ბრძანებას, რომელიც HEADstart-ის ტერმინალს ესმის.',
      },
    },
  ],
  options: [],
  concepts: ['terminal'],
  examples: { basic: { commands: ['help'] } },
  text: {
    en: {
      summary: 'Shows the commands you can use in the HEADstart terminal.',
      body: [
        {
          type: 'example',
          example: 'basic',
          caption: 'The short list; this page has the details.',
        },
      ],
    },
    ka: {
      summary: 'გიჩვენებს ბრძანებებს, რომლებიც HEADstart-ის ტერმინალში შეგიძლია გამოიყენო.',
      body: [{ type: 'example', example: 'basic', caption: 'მოკლე სია; დეტალები ამ გვერდზეა.' }],
    },
  },
};
