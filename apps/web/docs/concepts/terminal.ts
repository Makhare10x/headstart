import type { Concept } from '../types';

export const terminal: Concept = {
  slug: 'terminal',
  world: 1,
  commands: ['ls', 'cat', 'echo', 'touch', 'rm', 'pwd', 'help'],
  levels: [],
  related: ['repository', 'three-areas'],
  examples: {
    look: {
      files: { 'recipe.txt': 'Khachapuri\n- cheese\n', 'src/app.js': 'console.log("hi")\n' },
      commands: ['pwd', 'ls', 'cat recipe.txt'],
    },
    files: {
      commands: [
        'echo "Hello" > notes.txt',
        'echo "More" >> notes.txt',
        'touch todo.txt',
        'ls',
        'rm todo.txt',
        'cat notes.txt',
      ],
    },
    typo: {
      commands: [
        { cmd: 'gti status', fails: true },
        { cmd: 'git stash', fails: true },
      ],
    },
  },
  text: {
    en: {
      title: 'The terminal',
      summary:
        'The terminal is where you type commands. HEADstart has a real one: Git commands plus a few shell commands for looking at and changing files.',
      body: [
        { type: 'h', text: 'What it is' },
        {
          type: 'p',
          text: 'A **terminal** (also called the command line or shell) is a text window: you type a command, press Enter, and it prints an answer. Programmers use Git mostly this way, so HEADstart teaches it this way too.',
        },
        {
          type: 'p',
          text: 'The `$` at the start of a line is the **prompt**: the terminal is ready for your command. You do not type the `$` yourself.',
        },
        { type: 'h', text: 'How a command is built' },
        {
          type: 'p',
          text: 'A command is words separated by spaces. The first word is the program, the rest are **arguments**. Arguments that start with `-` are **options** (also called flags) that change what the command does.',
        },
        {
          type: 'table',
          head: ['Part', 'In `git commit -m "Add menu"`'],
          rows: [
            ['Program', '`git`'],
            ['Subcommand', '`commit`'],
            ['Option', '`-m`'],
            ['Value of the option', '`"Add menu"`'],
          ],
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'Put text with spaces in quotes, like `"Add menu"`. Without quotes, each word becomes a separate argument.',
        },
        { type: 'h', text: 'Looking around' },
        {
          type: 'p',
          text: '`pwd` prints the folder you are in, `ls` lists its files and folders, and `cat` prints what is inside a file.',
        },
        {
          type: 'example',
          example: 'look',
          caption: 'Where am I, what is here, and what is in the recipe?',
        },
        { type: 'h', text: 'Changing files' },
        {
          type: 'p',
          text: 'In HEADstart you change files from the terminal (or with the buttons in the Files panel, which type these same commands for you):',
        },
        {
          type: 'list',
          items: [
            '`echo "text" > file` writes text into a file, replacing what was there.',
            '`echo "text" >> file` adds a line at the end.',
            '`touch file` creates an empty file.',
            '`rm file` deletes a file.',
          ],
        },
        { type: 'example', example: 'files', caption: 'Create, extend, list and delete files.' },
        { type: 'h', text: 'Shortcuts that save typing' },
        {
          type: 'table',
          head: ['Key', 'What it does'],
          rows: [
            ['Enter', 'Run the command'],
            ['Tab', 'Complete a command, file name or branch name when only one fits'],
            ['Up / Down arrows', 'Step through the commands you typed before'],
          ],
        },
        {
          type: 'p',
          text: 'Type `help` to see every command HEADstart understands, or open the [commands reference](/commands) section of the site.',
        },
        { type: 'h', text: 'When something goes wrong' },
        {
          type: 'p',
          text: "Red lines are errors: the command did nothing, so nothing is broken. Yellow lines are HEADstart's tips explaining what happened. Real Git commands that HEADstart does not support yet say so honestly.",
        },
        {
          type: 'example',
          example: 'typo',
          caption: 'A typo, and a real command that arrives in a later level.',
        },
      ],
    },
    ka: {
      title: 'ტერმინალი',
      summary:
        'ტერმინალში ბრძანებებს კრეფ. HEADstart-ს ნამდვილი ტერმინალი აქვს: Git-ის ბრძანებები და რამდენიმე სხვა ბრძანება ფაილების სანახავად და შესაცვლელად.',
      body: [
        { type: 'h', text: 'რა არის' },
        {
          type: 'p',
          text: '**ტერმინალი** (მას ბრძანებების ხაზს ან შელსაც ეძახიან) ტექსტური ფანჯარაა: კრეფ ბრძანებას, აჭერ Enter-ს და ის პასუხს ბეჭდავს. პროგრამისტები Git-ს ძირითადად ასე იყენებენ, ამიტომ HEADstart-იც ასე გასწავლის.',
        },
        {
          type: 'p',
          text: 'ხაზის დასაწყისში `$` **პრომპტია** (prompt): ნიშანი, რომ ტერმინალი შენს ბრძანებას ელოდება. `$`-ს თავად არ კრეფ.',
        },
        { type: 'h', text: 'როგორ არის აწყობილი ბრძანება' },
        {
          type: 'p',
          text: 'ბრძანება ჰარით გამოყოფილი სიტყვებია. პირველი სიტყვა პროგრამაა, დანარჩენი **არგუმენტებია**. `-`-ით დაწყებული არგუმენტები **პარამეტრებია** (მათ ფლაგებსაც ეძახიან), რომლებიც ბრძანების მოქმედებას ცვლის.',
        },
        {
          type: 'table',
          head: ['ნაწილი', 'ბრძანებაში `git commit -m "Add menu"`'],
          rows: [
            ['პროგრამა', '`git`'],
            ['ქვებრძანება', '`commit`'],
            ['პარამეტრი', '`-m`'],
            ['პარამეტრის მნიშვნელობა', '`"Add menu"`'],
          ],
        },
        {
          type: 'note',
          tone: 'tip',
          text: 'ჰარის შემცველი ტექსტი ბრჭყალებში ჩასვი, მაგალითად, `"Add menu"`. ბრჭყალების გარეშე ყოველი სიტყვა ცალკე არგუმენტი გახდება.',
        },
        { type: 'h', text: 'მიმოხედვა' },
        {
          type: 'p',
          text: '`pwd` ბეჭდავს საქაღალდეს, რომელშიც ხარ, `ls` მის ფაილებსა და საქაღალდეებს ჩამოთვლის, `cat` კი ფაილის შიგთავსს ბეჭდავს.',
        },
        { type: 'example', example: 'look', caption: 'სად ვარ, რა არის აქ და რა წერია რეცეპტში?' },
        { type: 'h', text: 'ფაილების შეცვლა' },
        {
          type: 'p',
          text: 'HEADstart-ში ფაილებს ტერმინალიდან ცვლი (ან ფაილების პანელის ღილაკებით, რომლებიც შენს ნაცვლად სწორედ ამ ბრძანებებს კრეფს):',
        },
        {
          type: 'list',
          items: [
            '`echo "text" > file` ტექსტს ფაილში წერს და იქ არსებულს ცვლის.',
            '`echo "text" >> file` ბოლოში ხაზს ამატებს.',
            '`touch file` ცარიელ ფაილს ქმნის.',
            '`rm file` ფაილს შლის.',
          ],
        },
        {
          type: 'example',
          example: 'files',
          caption: 'ფაილების შექმნა, შევსება, ჩამოთვლა და წაშლა.',
        },
        { type: 'h', text: 'მალსახმობები, რომლებიც აკრეფას გიმარტივებს' },
        {
          type: 'table',
          head: ['კლავიში', 'რას აკეთებს'],
          rows: [
            ['Enter', 'ბრძანებას უშვებს'],
            [
              'Tab',
              'ბოლომდე წერს ბრძანების, ფაილის ან ბრანჩის სახელს, თუ მხოლოდ ერთი ვარიანტი ერგება',
            ],
            ['ზემოთ / ქვემოთ ისრები', 'ადრე აკრეფილ ბრძანებებს სათითაოდ აბრუნებს'],
          ],
        },
        {
          type: 'p',
          text: 'აკრიფე `help`, რომ ნახო ყველა ბრძანება, რომელიც HEADstart-ს ესმის, ან გახსენი საიტის [ბრძანებების აღწერა](/commands).',
        },
        { type: 'h', text: 'როცა რამე არასწორად მიდის' },
        {
          type: 'p',
          text: 'წითელი ხაზები შეცდომის შეტყობინებებია: ბრძანებამ არაფერი გააკეთა, ამიტომ არაფერი გაფუჭებულა. ყვითელი ხაზები HEADstart-ის მინიშნებებია, რომლებიც ხსნის, რა მოხდა. Git-ის ნამდვილი ბრძანებები, რომლებსაც HEADstart ჯერ არ უჭერს მხარს, ამას პატიოსნად გეუბნება.',
        },
        {
          type: 'example',
          example: 'typo',
          caption:
            'შეცდომით აკრეფილი ბრძანება და ნამდვილი ბრძანება, რომელიც შემდეგ დონეებში გამოჩნდება.',
        },
      ],
    },
  },
};
