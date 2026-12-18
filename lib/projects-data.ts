// Project data shared by the cards (client) and the /projects/[slug] pages
// (server). Numbers here must match the resume fact bank; do not round up.

export type TechKey =
  | "next"
  | "ts"
  | "react"
  | "three"
  | "prisma"
  | "cloud"
  | "langchain"
  | "langgraph"
  | "rag"
  | "node"
  | "motion"
  | "tailwind"
  | "bun"
  | "eslint"
  | "radixui"
  | "charts"
  | "github"
  | "fastapi"
  | "redis"
  | "celery"
  | "tldraw"
  | "css3"
  | "python"
  | "anthropic"
  | "claude"
  | "gemini"
  | "llama"
  | "postgres"
  | "docker"
  | "vite"
  | "express"
  | "mongodb"
  | "socketio"
  | "supabase"
  | "js"
  | "ml"
  | "modal"
  | "clerk"
  | "dodo"
  | "swift"
  | "sqlite"
  | "drizzle"
  | "otel"
  | "voice"
  | "macos"
  | "chrome"
  | "ollama"
  | "ffmpeg";

export type TechItem = TechKey | { label: string; tooltip?: string };

export type ProjectStatus = "live" | "building" | "not-started" | "local" | "oss";

export interface ProjectDetail {
  // page title and description for search results: ~60 and ~155 characters
  seoTitle: string;
  seoDescription: string;
  // what the cover screenshot shows
  alt: string;
  // first commit and last meaningful change, from the repo (YYYY-MM-DD)
  created: string;
  updated: string;
  // schema.org applicationCategory / operatingSystem
  category: string;
  os?: string;
  languages: string[];
  // one sentence that answers "what is it", written to be quoted
  what: string;
  how: string[];
  numbers?: string[];
  story?: { title: string; body: string };
  // for open-source tools: how someone else can run it
  use?: { needs: string; steps: string[] };
  stack: string[];
}

export interface Project {
  title: string;
  slug: string;
  featured?: boolean;
  // something I made for my own use; gets its own group on /projects
  tool?: boolean;
  src: string;
  lightModeSrc?: string;
  video: string;
  description: string;
  tech: TechItem[];
  // empty string when the repo is private
  github: string;
  live: string;
  starsText?: string;
  backgroundImage?: string;
  status?: ProjectStatus;
  // screenshots shown in place of a demo video, until there is one
  // cover: same shot as the cover, so the project page skips it
  gallery?: { src: string; caption: string; cover?: boolean }[];
  detail?: ProjectDetail;
}

export const statusLabel: Record<ProjectStatus, string> = {
  live: "Live",
  building: "Building",
  "not-started": "Not started yet",
  local: "macOS app",
  oss: "Open source",
};

export const projects: Project[] = [
  {
    title: "Bumblebee",
    slug: "bumblebee",
    featured: true,
    src: "/project-image/bumblebee-cover.webp",
    lightModeSrc: "/project-image/bumblebee-cover.webp",
    video: "",
    description:
      "A Hinglish voice agent for macOS. It usually answers in under a second, reads your screen, and asks out loud before it deletes anything.",
    tech: ["python", "voice", "gemini", "macos"],
    github: "https://github.com/sehajmakkar/bumblebee",
    live: "https://broskiiii.vercel.app/",
    backgroundImage: "/card-bg/4.webp",
    status: "building",
    gallery: [
      {
        src: "/project-image/bumblebee/latency.webp",
        caption: "Where one spoken turn goes: 648 ms, the sum of each stage's median over 10 turns",
      },
      {
        src: "/project-image/bumblebee/turn-taking.webp",
        caption: "It waits through \"matlab…\" and goes quiet when you talk over it",
      },
    ],
    detail: {
      seoTitle: "Bumblebee: Hinglish voice agent for macOS",
      seoDescription:
        "Bumblebee is a Hinglish voice agent for macOS that answers in under a second, reads your screen and asks before deleting. How it works, with numbers.",
      alt: "Bumblebee's waitlist page: a marble figure talking to a marble robot at a Mac, with the line Talk to your Mac, it does the clicking",
      created: "2026-12-02",
      updated: "2026-12-10",
      category: "UtilitiesApplication",
      os: "macOS",
      languages: ["Python", "TypeScript"],
      what: "Bumblebee is a Hinglish voice agent for macOS that usually answers in under a second, reads what's on your screen, and does jobs on your Mac, asking out loud before it deletes anything.",
      how: [
        "Sarvam turns speech into text, a Qwen model on Groq answers, and Cartesia speaks it, all streaming through a Pipecat pipeline. I wrote the macOS audio layer, which uses Apple's echo cancellation so it doesn't hear itself.",
        "Turn-taking is tuned for Hinglish. It waits through \"matlab…\" and \"woh…\", and if you only say \"haan\" while it's talking, it pauses and then carries on.",
        "It reads the window in front through the macOS Accessibility API. Circle something with your cursor and on-device OCR reads just that. A vision model looks only when text isn't enough.",
        "Quick tools open apps, search, set reminders and move files to the Trash. Longer jobs go to a background agent that writes its own scripts and runs them in a macOS sandbox with no network.",
        "Deleting needs a spoken yes, checked in code and not just in the prompt. Silence means no, and \"ruko\" stops it.",
      ],
      numbers: [
        "0.64 s median from your last word to its first sound, over 10 live turns. With screen reading and tools running, 0.99 s over 20 turns.",
        "Goes quiet within 5 ms of detecting your voice, in all 5 interruptions measured.",
        "Times it audibly cut me off mid-thought: 4 of 30 turns before tuning, 1 of 16 after.",
        "Background agent: 31 of 32 test jobs done, 10.7 s median, on generated files and without the voice loop.",
      ],
      story: {
        title: "The sandbox with a side door",
        body: "My evals caught the background agent's script writing to my real clipboard, from inside a sandbox whose tests had all passed. I had blocked network access and file writes, but on macOS a process can still ask other apps to act for it: the clipboard, the browser, Mail. Now a script can reach only nine system services, and two new tests keep it that way.",
      },
      stack: [
        "Python 3.12 + asyncio",
        "Pipecat",
        "Sarvam speech-to-text",
        "Qwen on Groq",
        "Cartesia text-to-speech",
        "Gemini (background agent)",
        "Apple Voice Processing I/O",
        "Silero VAD + Smart Turn",
        "macOS Accessibility API + Vision OCR",
        "Seatbelt sandbox",
        "Next.js (waitlist site)",
        "pytest",
      ],
    },
  },
  {
    title: "Vero",
    slug: "vero",
    featured: true,
    src: "/project-image/vero-cover.webp",
    lightModeSrc: "/project-image/vero-cover.webp",
    video: "https://www.youtube.com/embed/KV65sAj8Za4",
    description:
      "Cursor for LaTeX resumes. Press Ctrl+K and the AI edit streams in as a diff you accept or reject, with ATS scoring built in.",
    tech: ["next", "ts", "postgres", "drizzle", "gemini", "clerk", "docker", "cloud"],
    github: "https://github.com/sehajmakkar/Vero",
    live: "https://www.withvero.app/",
    starsText: "Startup",
    backgroundImage: "/card-bg/5.webp",
    status: "live",
    detail: {
      seoTitle: "Vero: AI LaTeX resume editor",
      seoDescription:
        "Vero is an AI-native LaTeX editor for resumes. Press Ctrl+K, review the AI edit as a diff, and check your ATS score. How it works and how it was built.",
      alt: "Vero home page: a LaTeX writing workspace for resumes and technical documents",
      created: "2026-02-20",
      updated: "2026-10-02",
      category: "BusinessApplication",
      os: "Web",
      languages: ["TypeScript"],
      what: "Vero is an AI-native LaTeX editor for resumes and technical documents, where every AI edit arrives as a diff you can accept or reject.",
      how: [
        "Select text and press Ctrl+K: Gemini's edit streams in as a reviewable diff instead of overwriting your work.",
        "Every AI edit is checked against 13+ validation rules before you see it.",
        "ATS scoring combines rule-based checks with LLM grading.",
        "Imports existing resumes from PDF and DOCX, autosaves, and shows a live PDF preview.",
        "Payments through Dodo Payments with signed webhooks; files stored on Cloudflare R2.",
      ],
      story: {
        title: "The hardest part: LaTeX doesn't run on serverless",
        body: "Compiling worked locally and broke on Vercel, because serverless hosts have no TeX. I split compilation into its own Dockerized TeX Live service: secret-authed, a temp directory per job, shell escape off, a 60 second timeout, a 500 KB input limit, a bounded queue, and automatic fallback across pdflatex, xelatex and lualatex.",
      },
      stack: [
        "Next.js (App Router)",
        "TypeScript",
        "PostgreSQL + Drizzle ORM",
        "Clerk",
        "Gemini API",
        "CodeMirror 6",
        "Zustand, TanStack Query, Zod",
        "Express + Docker (TeX Live)",
        "Cloudflare R2",
        "Dodo Payments",
        "Vitest",
      ],
    },
  },
  {
    title: "McAgent",
    slug: "mcagent",
    featured: true,
    src: "/project-image/mcagent-cover.webp",
    lightModeSrc: "/project-image/mcagent-cover.webp",
    video: "",
    description:
      "A local-first macOS agent that catches promises you made on screen and drafts the follow-up. It can't send on its own: you approve every email.",
    tech: ["swift", "python", "fastapi", "gemini", "sqlite"],
    github: "https://github.com/sehajmakkar/contextagent",
    live: "",
    backgroundImage: "/card-bg/2.webp",
    status: "local",
    gallery: [
      {
        src: "/project-image/mcagent/inbox.webp",
        caption: "The inbox: open loops found on screen, each with the quote that created it",
        cover: true,
      },
      {
        src: "/project-image/mcagent/draft.webp",
        caption: "Close it for me: the agent drafts the email, nothing sends until you approve",
      },
      {
        src: "/project-image/mcagent/menu-bar.webp",
        caption: "The menu-bar panel",
      },
    ],
    detail: {
      seoTitle: "McAgent: local-first macOS AI agent",
      seoDescription:
        "A local-first macOS agent that remembers your screen, finds promises you made and drafts the follow-up. It has no send tool. Design, evals and results.",
      alt: "McAgent inbox listing open loops found on screen, with recent memories beside it",
      created: "2026-10-23",
      updated: "2026-11-09",
      category: "ProductivityApplication",
      os: "macOS",
      languages: ["Swift", "Python"],
      what: "McAgent is a local-first macOS menu-bar agent that remembers what was on your screen, finds open loops like promises and follow-ups, and drafts the email to close them, sending nothing without your approval.",
      how: [
        "Reads on-screen text through the macOS Accessibility API. No screenshots.",
        "Stores memories in SQLite with FTS5 and sqlite-vec, and searches them with hybrid keyword + embedding retrieval.",
        "A hand-written function-calling loop searches memory and Gmail, drafts a reply, waits for you to approve the exact text, then checks it landed in Sent.",
        "The agent has no send tool. Recipient and authority rules live in code, and screen text is treated as data, never as instructions.",
      ],
      numbers: [
        "97% Recall@5 and 0.94 MRR on memory search (31 questions over 45 memories).",
        "Open-loop detection: 100% precision and recall on 43 labelled screens; 91% precision and 100% recall on 16 held-out screens; 0 unsafe closes.",
        "12/12 agent scenarios passed, including prompt injection. 0 emails sent by the agent.",
      ],
      story: {
        title: "The eval that passed and was still wrong",
        body: "My first agent eval scored 10/10, while one of the drafts agreed to renew an 11-month lease on the user's behalf. The rubric had no axis for authority. I fixed the eval first, then moved the rule out of the prompt and into code.",
      },
      stack: [
        "Swift 6 / SwiftUI",
        "macOS Accessibility API",
        "Python 3.13 + FastAPI + Pydantic",
        "SQLite (WAL) + FTS5 + sqlite-vec",
        "Gemini embeddings + Gemini Flash",
        "SSE streaming",
        "Gmail API (OAuth token in Keychain)",
        "pytest",
      ],
    },
  },
  {
    title: "Agent Labs",
    slug: "agent-labs",
    featured: true,
    src: "/project-image/agent-labs-cover.webp",
    lightModeSrc: "/project-image/agent-labs-cover.webp",
    video: "",
    description:
      "Find the exact step where an AI agent went wrong, and prove the fix. Auto-Blame finds it 92% of the time on 50 planted bugs.",
    tech: ["python", "gemini", "otel", "sqlite", "react", "ts"],
    github: "https://github.com/sehajmakkar/agent-labs",
    live: "https://agent-labs-chi.vercel.app",
    backgroundImage: "/card-bg/3.webp",
    status: "live",
    gallery: [
      {
        src: "/project-image/agent-labs/overview.webp",
        caption: "Record, evaluate, blame, fork, diff, lock it in",
      },
      {
        src: "/project-image/agent-labs/decision-tree.webp",
        caption: "Every run as a decision tree you can click through",
      },
      {
        src: "/project-image/agent-labs/fork.webp",
        caption: "A fork proving the fix: 5/5 with the change, 0/5 without",
      },
      {
        src: "/project-image/agent-labs/blame-accuracy.webp",
        caption: "Blame accuracy on 50 deliberately planted bugs",
      },
    ],
    detail: {
      seoTitle: "Agent Labs: AI agent evals and debugging",
      seoDescription:
        "Agent Labs records every AI agent run, finds the first wrong step (92% on 50 planted bugs) and proves the fix with controlled reruns.",
      alt: "Agent Labs decision tree of a support agent run, with the failed tool call in red",
      created: "2026-10-23",
      updated: "2026-10-30",
      category: "DeveloperApplication",
      languages: ["Python", "TypeScript"],
      what: "Agent Labs is an evaluation and debugging framework for AI agents: it records every run, finds the first step that went wrong, and proves a fix with controlled reruns.",
      how: [
        "JSONL eval datasets with programmatic checks (tool called, answer contains, grounded, max steps) plus an LLM judge with structured output.",
        "Failures are sorted into categories: wrong tool, invalid arguments, false claim, incomplete, timeout. Each task reports p50/p95 latency and cost.",
        "Deterministic replay of recorded runs, and forking from any step to rerun N times against a control, scored with Fisher's exact test.",
        "Trajectory diffs between models, and a CI gate that fails the build below a 90% pass rate.",
      ],
      numbers: [
        "Auto-Blame finds the first wrong step 92% of the time with Gemini Flash (72% with Flash-Lite) on 50 seeded failures from 10 bugs, against a 30% baseline.",
        "13/13 runs replayed identically offline, at $0.",
        "A fork proving a fix: 5/5 with the change vs 0/5 without (p = 0.008).",
      ],
      story: {
        title: "The fix that only looked significant",
        body: "One fix scored 4/5 against 0/5 and looked like a win. Reading the trajectories showed the agent was inventing IDs to get there. That's why every fix in Agent Labs has to survive a fork and a trajectory read, not just a pass rate.",
      },
      stack: [
        "Python 3.12 + uv",
        "Gemini Flash / Flash-Lite",
        "OpenTelemetry GenAI-style spans",
        "SQLite trace store",
        "React UI",
        "pytest",
        "GitHub Actions",
      ],
    },
  },
  {
    title: "Genomics AI",
    slug: "genomics-ai",
    featured: true,
    src: "/project-image/genomics-cover.webp",
    lightModeSrc: "/project-image/genomics-cover.webp",
    video: "https://www.youtube.com/embed/UoxcimVpSIU",
    description:
      "Variant analysis on Stanford's Evo 2 model with a GPU backend, checked against 20,000+ validated clinical records.",
    tech: ["next", "ts", "fastapi", "python", "modal"],
    github: "https://github.com/sehajmakkar/GenomicsAI",
    live: "https://genomics-ai.vercel.app/",
    backgroundImage: "/card-bg/1.webp",
    status: "live",
    detail: {
      seoTitle: "Genomics AI: variant analysis with Evo 2",
      seoDescription:
        "Genomics AI predicts whether a genetic variant is likely harmful, using the Evo 2 genomic model on serverless GPUs, compared with ClinVar records.",
      alt: "Genomics AI home page with the single-variant analysis form",
      created: "2025-05-20",
      updated: "2026-09-16",
      category: "EducationalApplication",
      os: "Web",
      languages: ["TypeScript", "Python"],
      what: "Genomics AI predicts whether a genetic variant is likely harmful, using Stanford's Evo 2 genomic language model on a GPU backend.",
      how: [
        "Search for a gene or browse a chromosome, pick a genome assembly such as hg19 or hg38, and enter a single-letter change to analyse.",
        "Next.js and TypeScript frontend, with a Python + FastAPI backend that runs Evo 2 inference on serverless GPUs through Modal.",
        "Integrates 5+ genomic APIs: reference sequences come from UCSC, gene and variant lookups from NCBI E-utilities and ClinVar.",
        "Shows each prediction with a confidence score, next to what ClinVar already says about known variants in that gene.",
      ],
      numbers: ["Predictions compared against 20,000+ validated clinical records."],
      stack: ["Next.js", "TypeScript", "Python", "FastAPI", "Evo 2", "Serverless GPUs (Modal)"],
    },
  },
  {
    title: "Explainer",
    slug: "explainer",
    featured: true,
    tool: true,
    src: "/project-image/explainer-cover.webp",
    lightModeSrc: "/project-image/explainer-cover.webp",
    video: "",
    description:
      "Give it an article, a PDF or a question and it makes a narrated, animated video in the style of 3Blue1Brown. Free, and runs on your Mac.",
    tech: ["python", "ollama", "gemini", "ffmpeg", "macos"],
    github: "https://github.com/sehajmakkar/explainer",
    live: "",
    backgroundImage: "/card-bg/2.webp",
    status: "oss",
    gallery: [
      {
        src: "/project-image/explainer/steps.webp",
        caption: "A scene from a finished video: each step appears as its line is spoken",
      },
      {
        src: "/project-image/explainer/scenes.webp",
        caption: "Some of the scene types it can draw",
      },
      {
        src: "/project-image/explainer/home.webp",
        caption: "Paste a link or add PDFs, and queue several at once",
      },
    ],
    detail: {
      seoTitle: "Explainer: turn articles into animated videos",
      seoDescription:
        "Explainer turns an article, PDF or question into a narrated, animated video in the style of 3Blue1Brown. Open source, free, and runs on your Mac.",
      alt: "Explainer playing a video about prompt chaining, with its chapters and a study guide beside it",
      created: "2026-12-16",
      updated: "2026-12-17",
      category: "EducationalApplication",
      os: "macOS",
      languages: ["Python", "Swift"],
      what: "Explainer is a Mac app that turns an article, a PDF or a question into a narrated, animated video you can learn from, with drawings in the style of 3Blue1Brown.",
      how: [
        "The AI never writes animation code. It fills in a form for one of 18 scene types, and hand-written Manim code draws it, so even a small local model gives a working video.",
        "Every item on screen has its own spoken line and its own piece of audio, so the picture and the voice can't drift apart.",
        "Code checks the script for lines that repeat, don't fit the screen, or use a number that isn't in the source, and sends only those lines back to be rewritten.",
        "Runs on your Mac with Qwen3.5 9B and the Kokoro voice, so nothing leaves it. You can switch the writing or the voice to Gemini's free tier.",
        "Each video comes with chapters, captions, a study guide with questions, and a script you can edit and redraw.",
      ],
      story: {
        title: "The model that skipped whole sections",
        body: "My first version took notes on the whole article and planned the video from them, and the 9B model dropped entire sections. Now the article is split along its own headings, and each request holds only that passage, so nothing can be skipped.",
      },
      use: {
        needs: "an Apple silicon Mac with 16 GB of memory, Homebrew, Xcode's command line tools and about 9 GB of disk space.",
        steps: [
          "Download the repo and run ./setup.sh",
          "Get the local model with ollama pull qwen3.5:9b, or skip this and use a free Gemini key",
          "Run mac/build.sh, open Explainer.app, and paste a link, some text or a question",
        ],
      },
      stack: [
        "Python",
        "Manim",
        "Qwen3.5 9B (Ollama)",
        "Kokoro text-to-speech",
        "Gemini (optional)",
        "ffmpeg",
        "Swift (Mac window)",
      ],
    },
  },
  {
    title: "Marginalia",
    slug: "marginalia",
    featured: true,
    tool: true,
    src: "/project-image/marginalia-cover.webp",
    lightModeSrc: "/project-image/marginalia-cover.webp",
    video: "",
    description:
      "Like Excalidraw, but on any webpage. Highlight, add notes and draw, and it's all still there when you reload. Adds dark mode too.",
    tech: ["js", "chrome"],
    github: "https://github.com/sehajmakkar/marginalia",
    live: "",
    backgroundImage: "/card-bg/1.webp",
    status: "oss",
    gallery: [
      {
        src: "/project-image/marginalia/shapes.webp",
        caption: "Boxes, arrows and underlines you can move, resize and recolour later",
      },
      {
        src: "/project-image/marginalia/dark.webp",
        caption: "Dark mode for sites that don't have one, with your marks adjusted to match",
      },
      {
        src: "/project-image/marginalia/list.webp",
        caption: "Every highlight and note on the page in one list, ready to copy as Markdown",
      },
    ],
    detail: {
      seoTitle: "Marginalia: draw and take notes on any webpage",
      seoDescription:
        "Marginalia is an open-source Chrome extension to highlight, take notes and draw on any webpage. Your marks stay after a reload, and it adds dark mode.",
      alt: "An article marked up with Marginalia: highlights, a note, a hand-drawn red box and a blue arrow",
      created: "2026-12-16",
      updated: "2026-12-16",
      category: "BrowserApplication",
      os: "Chrome",
      languages: ["JavaScript"],
      what: "Marginalia is a Chrome extension for highlighting, taking notes and drawing on any webpage, where everything you add is still there when you come back.",
      how: [
        "Draw with a pencil, marker, boxes, ellipses, arrows and lines, all slightly hand-drawn. A laser pointer is there for talking over a page, and fades by itself.",
        "Each highlight remembers its own words, the text on either side and its position, so it finds its place again after the page reloads or changes. If the passage is gone, your note stays in the list.",
        "It never edits the article's own HTML, because that breaks sites built with React. Highlights use the browser's CSS Custom Highlight API, and drawings sit in a layer of their own.",
        "Dark mode works on sites that don't have one and is remembered per site. Pages that are already dark are left alone.",
        "Private by design: no account, no server, no analytics. Your marks stay in your Chrome profile.",
      ],
      use: {
        needs: "Chrome 114 or newer. It isn't in the Chrome Web Store, so you load it from its folder.",
        steps: [
          "Download the repo and keep it somewhere permanent",
          "Open chrome://extensions, turn on Developer mode and click Load unpacked",
          "Choose the marginalia folder inside the repo, then select text on any page to start",
        ],
      },
      stack: ["JavaScript, no framework or build step", "Chrome Manifest V3", "CSS Custom Highlight API", "SVG", "Shadow DOM"],
    },
  },
  {
    title: "RunBook",
    slug: "runbook",
    src: "/project-image/runbook-cover.webp",
    lightModeSrc: "/project-image/runbook-cover.webp",
    video: "",
    description:
      "An AI manager that runs scheduled voice meetings to hold you accountable for your goals, like a workplace stand-up.",
    tech: ["next", "python", "postgres", "supabase"],
    github: "https://github.com/sehajmakkar/RunBook",
    live: "https://runbook.vercel.app/",
    backgroundImage: "/card-bg/3.webp",
    status: "building",
  },
  {
    title: "Chronos AI",
    slug: "chronos-ai",
    src: "/project-image/chronos-cover.webp",
    lightModeSrc: "/project-image/chronos-cover.webp",
    video: "https://www.youtube.com/embed/vdJw3kE1lqw",
    description:
      "A collaborative coding platform with an AI assistant that generates a project structure from a prompt, with real-time editing for teams.",
    tech: ["react", "node", "mongodb", "socketio", "gemini", "redis"],
    github: "https://github.com/sehajmakkar/ChronosAI",
    live: "https://chronos-ai-seven.vercel.app/",
    backgroundImage: "/card-bg/4.webp",
    status: "live",
  },
  {
    title: "DocTime",
    slug: "doctime",
    src: "/project-image/doctime-cover.webp",
    lightModeSrc: "/project-image/doctime-cover.webp",
    video: "",
    description:
      "Doctor appointment booking with separate dashboards and role-based access for admins, doctors and patients.",
    tech: ["mongodb", "react", "express", "node", "js"],
    github: "https://github.com/sehajmakkar/DocTime",
    live: "https://doc-time-rust.vercel.app/",
    status: "live",
  },
  {
    title: "ScreamShots",
    slug: "screamshots",
    src: "/project-image/screamshots-cover.webp",
    lightModeSrc: "/project-image/screamshots-cover.webp",
    video: "",
    description: "Drop in a screenshot and get a clean device mockup in seconds.",
    tech: ["ts", "next", "react", "motion"],
    github: "", // repo is private
    live: "https://screamshots.vercel.app/",
    backgroundImage: "/card-bg/1.webp",
    status: "live",
  },
];

export const featuredProjects = projects.filter((p) => p.featured);
export const mainProjects = featuredProjects.filter((p) => !p.tool);
export const toolProjects = featuredProjects.filter((p) => p.tool);
export const earlierProjects = projects.filter((p) => !p.featured);
export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
