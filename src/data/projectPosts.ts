import { Post } from '../types';

/**
 * Articles that ship with the code. They are shown with the ones saved in the
 * database and cannot be edited in the admin. A saved article with the same
 * slug replaces the one here.
 */
export const projectPosts: Post[] = [
  {
    id: 'project-student-hub',
    slug: 'student-hub-bacii-study-app',
    title: 'Building Student Hub: A Free BacII Study App for Grade 12 Students',
    excerpt: 'How Student Hub brings past papers, maths quizzes and live class battles together in one installable app, in Khmer and English.',
    category: 'Web Development',
    tags: ['webdevelopment', 'education', 'bacii', 'mathematics'],
    date: '2026-12-30',
    readTime: '2 min read',
    views: 0,
    coverImage: '/assets/student-hub-cover.jpg',
    content: `Grade 12 students in Cambodia prepare for one big exam: the BacII. **Student Hub** puts the things they need for it in one free app, in both Khmer and English.

### What students can do
- **Read past papers**: exam papers from 2012 to 2024 in 11 subjects, with official answer keys for some years. A few papers are still missing.
- **Practise maths**: quizzes for ten Grade 12 lessons, including limits, derivatives, integrals and probability, with the score shown straight away.
- **Compete in a BacII Battle**: the whole class answers the same question at the same time, and fast, correct answers score more.
- **Stay on schedule**: a countdown shows the days left until the next exam.
- **Get help**: students send homework to their teacher and ask friends when they are stuck.

### How it works
1. **It installs like an app**: Student Hub is a web app that can be added to iPhone, Android, Windows and Mac without an app store.
2. **New questions each time**: many maths questions are generated with fresh numbers, so repeating a lesson is real practice.
3. **Fair scoring**: answers are checked on the server. The correct answers and explanations are sent only after the student submits a quiz.
4. **Teacher approval**: a teacher approves each new student before the lessons open.

The app runs on Cloudflare Workers, with Supabase for accounts and data.

Student Hub is an independent project, not an official Ministry of Education website. [Open Student Hub](https://soth-for-student.brongtthx.workers.dev/en) to see it.`,
  },
  {
    id: 'project-soth-restaurant',
    slug: 'soth-restaurant-telegram-ordering',
    title: 'SOTH Restaurant: Taking Food Orders Through a Telegram Bot',
    excerpt: 'A restaurant ordering system where customers order inside a Telegram chat and staff run the kitchen from a web dashboard.',
    category: 'Web Development',
    tags: ['webdevelopment', 'telegram', 'inventory', 'restaurant'],
    date: '2026-12-30',
    readTime: '2 min read',
    views: 0,
    coverImage: '/assets/soth-restaurant-bot-cover.jpg',
    content: `Ordering food should not need another app. With **SOTH Restaurant**, customers order inside a Telegram chat, while staff manage everything from a private web dashboard.

### Ordering in the chat
1. **Browse**: choose a category or type the name of a dish.
2. **Fill the cart**: add or remove portions with buttons, and leave a note for the kitchen.
3. **Order**: confirm the total and pay cash on receipt.
4. **Track**: check recent orders, or cancel one while it is still pending.

### Running the kitchen
- **Orders**: staff update each order's status, and the customer is told on Telegram.
- **Menu**: staff edit dishes, prices and categories.
- **Stock**: every sale is recorded as a stock change, and the owner gets a message when a dish runs low.
- **Order type**: the restaurant can switch between pickup, table service and delivery.

### Keeping orders correct
The difficult part is what happens when things change while someone is ordering. At checkout, the system checks the stock and prices again. If a dish has sold out or a price has changed, the customer sees a message and can review the cart before ordering. Dishes are locked during checkout, so two customers cannot both buy the last portion.

The system uses a Telegram bot, Supabase for data and server functions, and a dashboard on Cloudflare Workers. The dashboard is private and only for staff. [Open the bot in Telegram](https://t.me/SOTH_RESTUARANT_BOT) to try it.`,
  },
  {
    id: 'project-soth-school-bot',
    slug: 'soth-school-telegram-bot',
    title: 'SOTH School Bot: School Information and Registration on Telegram',
    excerpt: 'A Telegram bot in Khmer and English where students and parents find class information, register, and ask the school questions.',
    category: 'Web Development',
    tags: ['webdevelopment', 'telegram', 'education'],
    date: '2026-12-30',
    readTime: '2 min read',
    views: 0,
    coverImage: '/assets/soth-school-bot-cover.jpg',
    content: `Parents and students often ask a school the same questions: which subjects are taught, when are the classes, and how much do they cost? **SOTH School Bot** answers them inside Telegram, in Khmer and English. It is made for a school that offers extra classes for Grades 7 to 12.

### What students and parents can do
- **Find information**: subjects, study times, tuition fees, common questions, the school's location and contact details.
- **Register for classes**: complete the whole registration in the chat.
- **Follow a registration**: see whether it is pending or approved, or cancel it.
- **Ask the school**: send a question and get the reply in the same chat.
- **Get announcements**: turn school news on or off at any time.

### How registration works
1. **Choose**: pick the grade, subjects and study times.
2. **Add details**: enter the student's name and a phone number.
3. **Confirm**: check everything, then send it and receive a reference number.
4. **Wait for approval**: the school reviews the registration and approves or rejects it.

### Behind the bot
School staff use a private web dashboard to review registrations, answer messages and send announcements. They can also update the subjects, schedules, fees and common questions there, so the bot's answers change without touching the code.

The bot uses Supabase for data and server functions, and its dashboard runs on Cloudflare Workers. [Open the bot in Telegram](https://t.me/SOTHSCHOOLBOT) to try it.`,
  },
  {
    id: 'project-stars-and-stories',
    slug: 'stars-and-stories-2026-volunteer-mc',
    title: 'Stars & Stories 2026: Volunteering as an MC for a Charity Stargazing Night',
    excerpt: 'How Team AXIOM, a group of students at the National University of Management, turned a night of stargazing into support for children in need.',
    category: 'Community',
    tags: ['volunteering', 'charity', 'publicspeaking', 'events'],
    date: '2026-12-30',
    readTime: '2 min read',
    views: 0,
    content: `In December 2026, Hout Ratanakvisoth volunteered as a Master of Ceremonies (MC) at **Stars & Stories 2026**, a charity stargazing night at the National University of Management (NUM) campus in Veal Sbov. The event was organized by **Team AXIOM**, a group of NUM students.

### A night under the stars
Stargazing was the heart of the event, but there was much more to do:
- **Stargazing**: guests looked at the night sky through a telescope.
- **Music**: a DJ and live acoustic performances.
- **Traditional Khmer games**: familiar games to play with friends and family.
- **Food and shopping**: booths selling food and other products.
- **Film**: a horror movie screening.

### Why it mattered
Stars & Stories was made to help others. The team sold tickets, and 75% of the money goes to children in need in Kampong Cham Province. Team AXIOM's goal was to support about 230 children at Prek Kruos Primary School.

### The volunteer role
Hout Ratanakvisoth was an MC for the event and also a member of its **Event & Logistics Team**, which Team AXIOM introduced in October 2026.

See more from the organizers on the [Team AXIOM Facebook page](https://www.facebook.com/people/Axiomofficial/61594559619904/).`,
  },
];
