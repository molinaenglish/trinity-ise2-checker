TRINITY ISE II (B2) WRITING CHECKER — DEPLOYMENT GUIDE
=====================================================
Files included:
- index.html      (Student web app interface)
- api/check.js    (Secure backend that hides your Gemini API key & checks the class passcode)
- vercel.json     (Vercel hosting configuration)

Quick Steps:
1. Unzip this folder on your computer.
2. Upload the contents to a new GitHub repository (github.com).
3. Import that repository into Vercel (vercel.com).
4. Add two Environment Variables in Vercel:
   - GEMINI_API_KEY  = your saved Gemini API key
   - CLASS_PASSCODE  = any password you want to give your students (e.g., ISE2-2026)
5. Click Deploy and share your live .vercel.app link with your students!
