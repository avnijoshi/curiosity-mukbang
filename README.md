# Curiosity Mukbang

A feast for the restless mind: a password-protected personal knowledge library with notes, quizzes and spaced repetition.

It is a static site with no build step and no server.

## Put it on GitHub Pages

1. Create a repository and upload everything in this folder, with `index.html` at the top level.
2. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
3. After a minute or two the site is at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## Where your data lives

Topics are encrypted with your password (PBKDF2 and AES-GCM) and saved in your browser. They are never sent to GitHub. Each visitor gets a separate vault.

- Data does not sync between browsers or devices. Use **Settings > Export and import** to move it.
- Clearing site data deletes the vault, and a forgotten password cannot be reset. Export a backup now and then.
- Exported backups are not encrypted, so do not commit them to this repository.

## AI features

None of these need a key:

- A YouTube link fills in its title and channel. Books and ideas get a summary from Wikipedia when a page matches.
- Summaries, questions, grading, suggestions and updates run in your own Claude chat. The app copies the request, you paste the reply back, and it fills in the rest. Other AI chats work too.
- For videos, paste the YouTube transcript to get a summary of what is really said.

One copy and paste can fill in up to four items at once.

To skip the copying, a person can add their own Gemini key under **Settings > AI help**. It is encrypted with their password, stays in their browser and is sent only to Google. With a key connected, new and existing items are filled in automatically while the page is open. When Gemini's free limit runs out, the app offers the Claude chat instead. Never put a key in this repository.

To use another AI service, set `CM.ai.provider` in `js/ai.js`.

To sync through Supabase, Firebase or another service, add a storage adapter in `js/vault.js`.

## Run it locally

    python3 -m http.server

Then open http://localhost:8000.

## Files

| File | What it does |
| --- | --- |
| `js/schedule.js` | Dates, review scheduling, topic format |
| `js/seed.js` | Sample topics |
| `js/vault.js` | Encryption, storage, app state |
| `js/ai.js` | AI provider and prompts |
| `js/ui.js` | Icons, plates, dialogs |
| `js/quiz.js` | Taste tests |
| `js/views.js` | Pages and topic panel |
| `js/app.js` | Lock screen, navigation, search |

Built with React, Tailwind CSS, Framer Motion and Lucide, loaded from jsDelivr.
