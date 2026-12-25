import {
  Brain,
  Calculator,
  Camera,
  Compass,
  Cpu,
  Database,
  GitBranch,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';

// Shared event directory for Home and Events pages.
export const eventList = [
  {
    id: 'brain-to-byte',
    title: 'Brain to Byte',
    category: 'Tech',
    icon: Cpu,
    color: 'text-pink-400',
    date: 'Feb 5, 2027 • 10:30 AM – 11:30 AM',
    description:
      'Two-member technical competition testing DSA, SQL, debugging, and algorithm-to-code teamwork.',
    details: {
      description:
        "Brain to Byte is a two-member team-based technical competition designed to test participants' knowledge of Data Structures and Algorithms (DSA), SQL, logical thinking, debugging, and programming skills through two challenging rounds at DOM LAB.",
      rounds: [
        {
          title: 'Round 1: Debugging Challenge (25 Minutes)',
          desc: '8 printed debugging questions covering DSA and SQL (2 marks each). Teams identify errors in code snippets or queries and write the appropriate corrections.',
        },
        {
          title: 'Round 2: Algorithm to Code (30 Minutes)',
          desc: 'Two programming questions are displayed. Participant A writes the algorithms with sample input and output (15 min); Participant B writes and executes the code on a laptop using only that information (15 min).',
        },
        {
          title: 'Tie-Breaker: Brain Blitz (5–10 Minutes)',
          desc: 'PPT-based rapid-fire challenge featuring code-output prediction or number-series patterns. First team to raise their hand and answer within 30 seconds earns the point.',
        },
      ],
      rules: [
        'Each team must consist of exactly two participants.',
        'Mobile phones and internet access are strictly prohibited during the competition.',
        'Round 1: Both participants may discuss and solve the 8 printed DSA and SQL questions together within 25 minutes.',
        'Round 2: Only Participant A may view the original questions (15 min); Participant B is not allowed to view them and must code using only Participant A’s written notes (15 min).',
        'No swapping of roles is permitted in Round 2.',
        'Participants must follow coordinator instructions; any form of malpractice results in disqualification.',
      ],
      teamSize: '2 Members',
      prize: 'Exciting Cash Prizes',
      coordinators: [
        'Santhosini (+91 9445896819)',
        'Varsha (+91 63810 72850)',
        'Shamini (+91 90250 24825)',
      ],
    },
  },
  {
    id: 'math-quiz',
    title: 'Math Quiz',
    category: 'Math',
    icon: Calculator,
    color: 'text-purple-400',
    date: 'Feb 5, 2027 • R1: 10:30 AM | R2: 3:15 PM',
    description:
      'Competitive technical event testing mathematical knowledge, aptitude, speed, and logical reasoning.',
    details: {
      description:
        "Math Quiz is a competitive and engaging technical event designed to test participants' aptitude, mathematical knowledge, speed, and logical reasoning across two rounds.",
      rounds: [
        {
          title: 'Round 1: Prelims (Written Test – MCQ)',
          desc: 'Mathematics-related objective and aptitude questions (10:30 – 11:30, Drawing Hall 30). Top performing teams will be shortlisted for Round 2.',
        },
        {
          title: 'Round 2: Mains (Quiz Round)',
          desc: 'Various interactive quiz formats among shortlisted finalists (3:15 – 4:00, Vivekananda Auditorium).',
        },
      ],
      rules: [
        'Team event consisting of 3 members per team.',
        'Use of any electronic devices and calculators is strictly prohibited.',
        'Follow the coordinators’ instructions.',
        'Judges’ decision is final.',
      ],
      teamSize: '3 Members',
      prize: 'Exciting Cash Prizes',
      coordinators: [
        'Sivaranjani G (7358458761)',
        'Naren Karthik S P (7200530332)',
      ],
    },
  },
  {
    id: 'crime-mystery',
    title: 'Crime Mystery',
    category: 'Tech + Math',
    icon: Search,
    color: 'text-pink-400',
    date: 'Feb 5, 2027 • 10:30 AM – 11:30 AM',
    description:
      'Separate real from fake evidence, analyze witness statements, and crack the crime case.',
    details: {
      description:
        'Crime Mystery is a team-based investigative event featuring 2 rounds at Srinivasa Ramanujan Hall. Round 1 progresses through multiple sub-rounds of increasing difficulty, while Round 2 challenges teams to identify the real evidence and uncover the murderer from witness statements, victim details, and mixed clues.',
      rounds: [
        {
          title: 'Round 1: Escalating Sub-Rounds',
          desc: 'Multiple sub-rounds starting with simple challenges and gradually increasing in difficulty (10:30 – 11:30, Srinivasa Ramanujan Hall).',
        },
        {
          title: 'Round 2: Crime Case Investigation',
          desc: 'Examine witness statements, victim details, and both real and fake evidence to isolate the real evidence and identify the murderer.',
        },
      ],
      rules: [
        'Each team consists of 2–3 members.',
        'No usage of electronic devices or calculators during the event.',
        'Interaction with other teams is not entertained.',
        'Malpractice leads to immediate disqualification.',
      ],
      teamSize: '2–3 Members',
      prize: 'Exciting Cash Prizes',
      coordinators: [
        'Dhwaraka S (9363472880)',
        'Kaviyarasi P (+91 89036 63770)',
        'Harshan Vishal U (8807755027)',
      ],
    },
  },
  {
    id: 'sql-quest',
    title: 'SQL – Query Quest',
    category: 'Tech',
    icon: Database,
    color: 'text-purple-400',
    date: 'Feb 5, 2027 • 11:45 AM – 12:45 PM (~2 hrs total)',
    description:
      'Technical event testing DBMS & SQL conceptual knowledge, logical thinking, and practical query execution.',
    details: {
      description:
        'SQL – Query Quest is a technical event designed to test participants’ understanding of Database Management Systems and Structured Query Language (SQL). The event evaluates conceptual knowledge, logical thinking, and practical query execution skills through competitive rounds at DOM LAB.',
      rounds: [
        {
          title: 'Round 1 (15 Minutes)',
          desc: '15 minutes test followed by 20 minutes evaluation and a short break.',
        },
        {
          title: 'Round 2 (45 Minutes Execution)',
          desc: '45 minutes query execution time (1 hour total including instructions and system allocation).',
        },
        {
          title: 'Tie-Breaker (5–10 Minutes, if required)',
          desc: 'Conducted only if needed to break ties between top-scoring participants.',
        },
      ],
      rules: [
        'Judging Criteria: Accuracy of answers.',
        'Judging Criteria: Correctness of SQL queries and output.',
        'Judging Criteria: Logical approach.',
        'Judging Criteria: Time efficiency.',
        'Judging Criteria: Overall performance.',
      ],
      teamSize: 'Individual',
      prize: 'Exciting Cash Prizes',
      coordinator: 'Menaka (86086 05321)',
      note: 'Format: 2 Rounds + Tie-breaker (if required) • Max time needed: Approximately 2 hours.',
    },
  },
  {
    id: 'potpourri',
    title: 'Potpourri',
    category: 'Non Tech + Math',
    icon: Sparkles,
    color: 'text-pink-400',
    date: 'Feb 5, 2027 • 11:45 AM – 12:45 PM',
    description:
      'Expect the unexpected — Pictionary, Connections, Brain Teasers, and a Hybrid Math Marathon.',
    details: {
      description:
        'Expect the unexpected — Think. Play. Conquer. A high-energy three-round team event at Drawing Hall 48 blending classic games, lateral puzzles, and mathematical thinking.',
      rounds: [
        {
          title: 'Round 1 & 2: Surprise Challenges',
          desc: 'May feature Pictionary, Reverse Pictionary, Dumb Charades, Memory Game, Connections, Brain Teasers, Puzzle Relay, Meme Battle, Human Calculator, and more. Actual activities are revealed on the day of the event.',
        },
        {
          title: 'Round 3: Hybrid Math Marathon',
          desc: 'Get your running shoes ready! Further details regarding this round will be revealed on the day of the event.',
        },
      ],
      rules: [
        'Each team must consist of exactly three members.',
        'The event consists of three rounds, with elimination taking place after each round based on team performance.',
        'Detailed instructions and specific rules for each round will be announced on the spot.',
        'Participants should be prepared for mathematical concepts, logical reasoning, and mathematical thinking integrated across the rounds.',
        'Electronic devices including mobile phones, calculators, smartwatches, and similar gadgets are strictly prohibited.',
        'Participants must be punctual and maintain discipline, sportsmanship, and fair play throughout the event.',
        'The organisers reserve the right to modify, add, remove, or alter any round, activity, or format; organisers’ decisions are final and binding.',
      ],
      teamSize: '3 Members',
      prize: 'Exciting Cash Prizes',
      coordinator: 'Mageshwaran V (6381966087)',
      note: 'Required Skill Set: Brain of Batman, telepathy of Professor X, observation skills of Sherlock Holmes, reflexes of The Flash, stamina of Naruto, flexibility of Luffy, intelligence of Hermione Granger, photographic memory of Doctor Strange, creativity of Tony Stark, teamwork of The Avengers, and luck of Captain Jack Sparrow. Disclaimer: Not mandatory — but having them might help. ;)',
    },
  },
  {
    id: 'math-treasure-hunt',
    title: 'Math Treasure Hunt',
    category: 'Math',
    icon: Compass,
    color: 'text-purple-400',
    date: 'Feb 5, 2027 • R1: 11:45 AM | R2: 2:00 PM',
    description:
      'Solve quantitative aptitude tests and mathematical map clues to reach the final treasure first.',
    details: {
      description:
        "Math Treasure Hunt is an exciting and challenging mathematical event designed to test participants' quantitative aptitude, logical thinking, problem-solving skills, and teamwork across two rounds.",
      rounds: [
        {
          title: 'Round 1: Prelims (Quantitative Aptitude)',
          desc: 'Written quantitative aptitude and mathematical problem-solving test (11:45 – 12:45, Drawing Hall 30). Top-performing teams are shortlisted for Round 2.',
        },
        {
          title: 'Round 2: Mains (Math Treasure Hunt)',
          desc: 'Shortlisted teams receive a map with campus locations and solve mathematical clues to unlock each next location. The team reaching the final destination in the shortest time wins (2:00 – 3:00).',
        },
      ],
      rules: [
        'Team event consisting of 3 members per team.',
        'Use of electronic devices and calculators is strictly prohibited.',
        'Teams must solve the mathematical clues to proceed to the next location.',
        'Participants must follow the given map and instructions provided by the coordinators.',
        'Teams must maintain discipline throughout the event.',
        'Judges’ decision is final.',
      ],
      teamSize: '3 Members',
      prize: 'Exciting Cash Prizes',
      coordinators: [
        'Saathvikaa M D (93422 71942)',
        'Divya T (6369399621)',
      ],
    },
  },
  {
    id: 'magic-matix',
    title: 'Magic Matix',
    category: 'Non Tech',
    icon: Wand2,
    color: 'text-pink-400',
    date: 'Feb 5, 2027 • 11:45 AM – 12:45 PM',
    description:
      'Unique crossword challenges bridging numerical precision with Mathematics & Computer Science acronyms.',
    details: {
      description:
        'Magic Matix is a dynamic Non-Technical event where logic meets mathematics through two 20-minute, 15-question crossword rounds bridging numerical precision and the dual meanings of Computer Science at Lecture Hall 1.',
      rounds: [
        {
          title: 'Round 1: Numeric Crossword (20 Minutes • 15 Questions)',
          desc: 'Fill the crossword with numbers only using English clues, removing decimals, powers, and special symbols (e.g., Pi 3.14 → 314). Top 10 teams qualify for Round 2.',
        },
        {
          title: 'Round 2: Math + CS Acronym Crossword (20 Minutes • 15 Questions)',
          desc: 'Fill the crossword with English acronyms that connect both Mathematics and Computer Science (e.g., PDF → Probability Density Function / Portable Document Format). Top 3 teams win prizes.',
        },
      ],
      rules: [
        'Team size: 2 members per team.',
        'Each round features a 15-question crossword with a 20-minute duration.',
        'Round 1 requires numeric-only entries (ignore decimals, exponentiation symbols, and special characters).',
        'Round 2 requires English acronyms spanning Mathematics and Computer Science.',
        'Any form of malpractice will lead to immediate disqualification.',
      ],
      teamSize: '2 Members',
      prize: '1st, 2nd & 3rd Prizes + Participation Certificates',
      coordinators: [
        'Yuvashree J (7395863598)',
        'Pragadeesh G (9791746449)',
      ],
      note: 'Tie-Breaking: Least time taken breaks ties on equal top scores. In Round 1, teams tied on both score and time both advance; in Round 2, a 5-question rapid-fire round decides the winner.',
    },
  },
  {
    id: 'fractal-factory',
    title: 'Fractal Factory',
    category: 'Tech',
    icon: GitBranch,
    color: 'text-purple-400',
    date: 'Feb 5, 2027 • 2:00 PM – 3:00 PM (45 mins)',
    description:
      'Explore fractals through a quiz, manual or digital fractal creation, and real-world innovation.',
    details: {
      description:
        'A 45-minute technical event at DOM LAB - EXT that explores fractals through mathematics, creativity, logical thinking, and digital design across three rounds.',
      rounds: [
        {
          title: 'Round 1: Fractal Quiz (5 Minutes • 20 Marks)',
          desc: 'Test knowledge of fractals, patterns, and applications.',
        },
        {
          title: 'Round 2: Fractal Creation (20 Minutes • 40 Marks)',
          desc: 'Create fractal patterns using manual or digital methods.',
        },
        {
          title: 'Round 3: Fractal Innovation (20 Minutes • 40 Marks)',
          desc: 'Design a unique fractal-based model and explain its real-world applications.',
        },
      ],
      rules: [
        'Team event with 2 to 3 members per team (minimum 2, maximum 3).',
        'Total event duration is 45 minutes.',
        'Participants will be judged based on their performance and marks in the event.',
        'The winner will be announced based on the final scoring method approved by the organisers.',
      ],
      teamSize: '2–3 Members',
      prize: 'Exciting Cash Prizes',
      coordinators: [
        'Sanjana S J (9487614469)',
        'Rajendra Marudhu K (99435 76613)',
      ],
    },
  },
  {
    id: 'war-of-wits',
    title: 'War of Wits (Shipwreck)',
    category: 'Non Tech + Math',
    icon: Brain,
    color: 'text-pink-400',
    date: 'Feb 5, 2027 • 2:00 PM – 3:00 PM',
    description:
      'Adopt a mathematical concept on a sinking ship and argue why yours deserves to survive.',
    details: {
      description:
        'An intellectual battlefield at Lecture Hall 2 where words are weapons, logic is strength, and creativity determines survival. Each participant takes on the identity of a mathematical concept on a sinking ship and must convince the judges why their concept deserves a spot through logical arguments, mathematical references, humour, and spontaneous thinking.',
      rounds: [
        {
          title: 'Shipwreck Battle (2:00 – 3:00)',
          desc: 'If registrations exceed the allotted limit, a preliminary round will shortlist finalists; otherwise, the event will be conducted in a single round at Lecture Hall 2.',
        },
      ],
      rules: [
        'This is an individual participation event.',
        'Participants must perform based on the topic or role allotted by the event coordinators.',
        'Participants must confidently present and defend their assigned roles within the allotted time limit.',
        'Creativity, humour, and spontaneous responses are encouraged.',
        'Vulgarity, personal attacks, and inappropriate behaviour are strictly prohibited.',
        'Participants will be judged based on creativity, confidence, communication, and convincing arguments.',
        'The judges’ decision will be final and binding.',
      ],
      teamSize: 'Individual',
      prize: 'Exciting Cash Prizes',
      coordinators: [
        'Janani A (6369860945)',
        'Deepshika V - Co-Coordinator (8925799304)',
      ],
    },
  },
  {
    id: 'photography-phone',
    title: 'Photography Phone',
    category: 'Non Tech',
    icon: Camera,
    color: 'text-pink-400',
    date: 'Feb 5, 2027 • Online',
    description:
      'Online smartphone photography contest featured on Instagram — highest likes wins.',
    details: {
      description:
        'Photography Phone is a mobile photography competition conducted as an online event. Participants register and capture photographs based on a common theme announced by the organisers. Entries are featured on a dedicated Instagram page, and the photograph receiving the highest number of likes is declared the winner.',
      rounds: [
        {
          title: 'Online Theme Submission',
          desc: 'Capture original smartphone photos on the announced theme; featured on the official event Instagram page.',
        },
      ],
      rules: [
        'The event is open to college students.',
        'Participants must register before the specified deadline.',
        'Participants must use their own smartphones to capture photographs.',
        'Photographs must be original and captured specifically for the event.',
        'Previously captured, downloaded, and AI-generated photographs are not allowed.',
        'Photographs must be based on the theme announced by the organisers.',
        'Photographs will be featured on the official Instagram page created for the event.',
        'The photograph receiving the highest number of likes will be declared the winner.',
        'Use of fake likes, bots, or other unfair methods to increase likes is prohibited.',
      ],
      teamSize: 'Individual',
      prize: 'Exciting Cash Prizes',
      coordinators: [
        'Jeevithaa (7845508041)',
        'Sharmilee (6369737691)',
      ],
    },
  },
];

// Full chronological schedule rendered on /schedule.
export const eventSchedule = [
  {
    time: '9:30 – 10:30 AM',
    eventId: 'inauguration',
    title: 'Inauguration Program',
    category: 'Ceremony',
    location: 'Vivekananda Auditorium',
    description: 'Inauguration ceremony of Mathrix ’27.',
  },
  {
    time: '10:30 – 11:30 AM',
    eventId: 'brain-to-byte',
    category: 'Tech',
    location: 'DOM LAB',
    description: 'Debugging challenge & Algorithm-to-Code team competition.',
    coordinator: 'Santhosini (+91 9445896819), Varsha (+91 63810 72850), Shamini (+91 90250 24825)',
  },
  {
    time: '10:30 – 11:30 AM',
    eventId: 'math-quiz',
    round: 1,
    category: 'Math',
    location: 'Drawing Hall 30',
    description: 'Prelims written MCQ test on aptitude and mathematics.',
    coordinator: 'Sivaranjani G (7358458761), Naren Karthik S P (7200530332)',
  },
  {
    time: '10:30 – 11:30 AM',
    eventId: 'crime-mystery',
    category: 'Tech + Math',
    location: 'Srinivasa Ramanujan Hall',
    description: 'Escalating sub-rounds & crime case evidence investigation.',
    coordinator: 'Dhwaraka S (9363472880), Kaviyarasi P (+91 89036 63770), Harshan Vishal U (8807755027)',
  },
  {
    time: '11:45 AM – 12:45 PM',
    eventId: 'sql-quest',
    category: 'Tech',
    location: 'DOM LAB',
    description: 'DBMS & SQL conceptual and practical query execution challenge (2 Rounds + Tie-breaker).',
    coordinator: 'Menaka (86086 05321)',
  },
  {
    time: '11:45 AM – 12:45 PM',
    eventId: 'potpourri',
    category: 'Non Tech + Math',
    location: 'Drawing Hall 48',
    description: 'Surprise rounds & Hybrid Math Marathon.',
    coordinator: 'Mageshwaran V (6381966087)',
  },
  {
    time: '11:45 AM – 12:45 PM',
    eventId: 'math-treasure-hunt',
    round: 1,
    category: 'Math',
    location: 'Drawing Hall 30',
    description: 'Prelims written quantitative aptitude round.',
    coordinator: 'Saathvikaa M D (93422 71942), Divya T (6369399621)',
  },
  {
    time: '11:45 AM – 12:45 PM',
    eventId: 'magic-matix',
    category: 'Non Tech',
    location: 'Lecture Hall 1',
    description: 'Numeric & Math-CS acronym crossword challenges.',
    coordinator: 'Yuvashree J (7395863598), Pragadeesh G (9791746449)',
  },
  {
    time: '2:00 – 3:00 PM',
    eventId: 'fractal-factory',
    category: 'Tech',
    location: 'DOM LAB - EXT',
    description: '45-minute fractal quiz, creation, and innovation challenge.',
    coordinator: 'Sanjana S J (9487614469), Rajendra Marudhu K (99435 76613)',
  },
  {
    time: '2:00 – 3:00 PM',
    eventId: 'war-of-wits',
    category: 'Non Tech + Math',
    location: 'Lecture Hall 2',
    description: 'Defend your mathematical concept in an intellectual shipwreck battle.',
    coordinator: 'Janani A (6369860945), Deepshika V (8925799304)',
  },
  {
    time: '2:00 – 3:00 PM',
    eventId: 'math-treasure-hunt',
    round: 2,
    category: 'Math',
    location: 'Drawing Hall 30',
    description: 'Mains campus map & mathematical clue hunt.',
    coordinator: 'Saathvikaa M D (93422 71942), Divya T (6369399621)',
  },
  {
    time: '3:15 – 4:00 PM',
    eventId: 'math-quiz',
    round: 2,
    category: 'Math',
    location: 'Vivekananda Auditorium',
    description: 'Mains quiz finale among shortlisted teams.',
    coordinator: 'Sivaranjani G (7358458761), Naren Karthik S P (7200530332)',
  },
  {
    time: '4:00 – 6:00 PM',
    eventId: 'valedictory',
    title: 'Valedictory Program',
    category: 'Ceremony',
    location: 'Vivekananda Auditorium',
    description: 'Valedictory ceremony and prize distribution of Mathrix ’27.',
  },
  {
    time: 'Online – All Day',
    eventId: 'photography-phone',
    category: 'Non Tech',
    location: 'Online',
    description: 'Online smartphone photography contest on Instagram.',
    coordinator: 'Jeevithaa (7845508041), Sharmilee (6369737691)',
  },
];
