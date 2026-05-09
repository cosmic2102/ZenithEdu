# CoachPro — Coaching Institute Manager

A simple, fast, mobile-friendly coaching institute management app built with Next.js, TypeScript, Tailwind CSS, and Firebase.

---

## 🗂️ Folder Structure

```
coaching-app/
├── src/
│   ├── app/
│   │   ├── page.tsx                   ← Login page
│   │   ├── layout.tsx                 ← Root layout
│   │   ├── globals.css                ← Global styles
│   │   ├── admin/
│   │   │   ├── page.tsx               ← Admin dashboard
│   │   │   ├── teachers/page.tsx      ← Manage teachers
│   │   │   ├── students/page.tsx      ← Manage students
│   │   │   └── classes/page.tsx       ← Manage classes
│   │   └── teacher/
│   │       ├── page.tsx               ← Teacher dashboard
│   │       ├── attendance/page.tsx    ← Take attendance
│   │       └── marks/page.tsx         ← Upload marks
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx            ← Navigation sidebar
│   │   │   ├── Navbar.tsx             ← Top navbar
│   │   │   └── DashboardLayout.tsx    ← Page wrapper
│   │   └── ui/
│   │       └── index.tsx              ← Reusable UI components
│   ├── context/
│   │   └── AuthContext.tsx            ← Auth state provider
│   ├── lib/
│   │   ├── firebase.ts                ← Firebase init
│   │   ├── firestore.ts               ← All DB functions
│   │   └── notifications.ts           ← Email via EmailJS
│   └── types/
│       └── index.ts                   ← TypeScript types
├── firestore.rules                    ← Security rules
├── firestore.indexes.json             ← Firestore indexes
├── firebase.json                      ← Firebase config
├── .env.local.example                 ← Env vars template
└── README.md
```

---

## ⚙️ Step-by-Step Setup

### Step 1 — Install Dependencies

```bash
cd coaching-app
npm install
```

---

### Step 2 — Create Firebase Project

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add Project** → name it (e.g. `coaching-app`) → Continue
3. Disable Google Analytics (not needed) → **Create Project**

#### Enable Authentication
- Left sidebar → **Authentication** → **Get Started**
- Click **Email/Password** → Enable → **Save**

#### Create Firestore Database
- Left sidebar → **Firestore Database** → **Create Database**
- Choose **Start in test mode** (we'll apply proper rules later)
- Select your region (e.g. `asia-south1` for India) → **Done**

#### Get Firebase Config
- Click the ⚙️ gear → **Project Settings**
- Scroll to **Your apps** → Click **</>** (Web)
- Register app → Copy the `firebaseConfig` object

---

### Step 3 — Set Up Environment Variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your Firebase config values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123:web:abc123
```

---

### Step 4 — Create Your Admin Account

1. Go to Firebase Console → **Authentication** → **Users** → **Add User**
2. Enter your admin email and a strong password
3. Copy the **UID** shown in the users table

**Update two files with your admin info:**

In `src/context/AuthContext.tsx` (line ~15):
```typescript
const ADMIN_EMAILS = ['your-admin@email.com']; // ← Your email
```

In `src/app/page.tsx` (line ~34):
```typescript
const adminEmails = ['your-admin@email.com']; // ← Same email
```

In `firestore.rules` (line ~16):
```
request.auth.uid in ['PASTE_YOUR_ADMIN_UID_HERE']
```

---

### Step 5 — Set Up EmailJS (for parent notifications)

1. Go to [https://www.emailjs.com](https://www.emailjs.com) → Sign up (free)
2. **Email Services** → Add Service → Gmail (or any SMTP)
3. **Email Templates** → Create two templates:

**Attendance Template** (`template_attendance`):
```
Subject: Attendance Update — {{student_name}}

Dear {{to_name}},

{{message}}

Date: {{date}}
Class: {{class_name}}

— CoachPro
```

**Marks Template** (`template_marks`):
```
Subject: Test Results — {{student_name}}

Dear {{to_name}},

{{message}}

Subject: {{subject}}
Score: {{obtained_marks}} / {{total_marks}} ({{percentage}}%)
Grade: {{grade}}
{{#remarks}}Remarks: {{remarks}}{{/remarks}}

— CoachPro
```

4. Go to **Account** → **API Keys** → copy your Public Key
5. Update `.env.local`:
```env
NEXT_PUBLIC_EMAILJS_SERVICE_ID=service_xxxxxxx
NEXT_PUBLIC_EMAILJS_TEMPLATE_ATT=template_xxxxxxx
NEXT_PUBLIC_EMAILJS_TEMPLATE_MARKS=template_xxxxxxx
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=xxxxxxxxxxxxxx
```

---

### Step 6 — Deploy Firestore Security Rules

Install Firebase CLI:
```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # Select your project
firebase deploy --only firestore:rules,firestore:indexes
```

---

### Step 7 — Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — log in with your admin account.

---

### Step 8 — Deploy to Vercel (Free)

```bash
npm install -g vercel
vercel
```

Or go to [https://vercel.com](https://vercel.com):
1. Import your GitHub repo
2. Add all `NEXT_PUBLIC_*` env variables from `.env.local`
3. Deploy!

---

## 👤 How to Add Your First Teacher

1. Log in as Admin
2. Go to **Teachers** page
3. Click **Add Teacher**
4. Enter name, Teacher ID (e.g. T001), email, password
5. The teacher can now log in at your app URL

## 🏫 Typical Workflow

```
Admin:
  1. Create classes (Admin → Classes)
  2. Add teachers (Admin → Teachers)
  3. Add students with parent info (Admin → Students)

Teacher:
  1. Login
  2. Go to Attendance → Select class → Mark → Save → Notify Parents
  3. Go to Marks → Create Test → Enter marks → Save → Notify Parents
```

---

## 🔒 Security Notes

- Teachers only see their own classes
- Teachers cannot modify other teachers' data
- Only admin can add/delete teachers, students, classes
- Parents receive updates via email only (no app login required)

---

## 📱 Mobile Tips

- The app is fully responsive — teachers can use it on any phone
- Large tap targets for easy attendance marking
- One-tap toggle for Present/Absent
- Works great on Chrome mobile

---

## 🆓 Free Tier Limits

| Service | Free Limit |
|---------|-----------|
| Firebase Auth | 10,000 users/month |
| Firestore reads | 50,000/day |
| Firestore writes | 20,000/day |
| EmailJS | 200 emails/month |
| Vercel | Unlimited hobby deployments |

For a small institute (< 500 students), all of these should be sufficient.
