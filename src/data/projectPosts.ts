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
    coverImage: '/assets/soth-restaurant-cover.jpg',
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

The system uses a Telegram bot, Supabase for data and server functions, and a dashboard on Cloudflare Workers. The [dashboard](https://soth-restaurant.brongtthx.workers.dev/) is for staff, so it opens on a sign-in page.`,
  },
];
