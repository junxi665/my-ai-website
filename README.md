# AI TORTURE LAB

A single-page, browser-based virtual AI stress-test environment.

## Features
- OpenAI-compatible chat completions API configuration (endpoint, key, model).
- Procedural Three.js humanoid avatar.
- Synthetic event tool shelf and local stress/fatigue/integrity state.
- Manual camera preview and screenshot attachment for vision-capable models.
- Local event trace and optional browser-local API configuration storage.

## Deploy
GitHub Actions workflow at `.github/workflows/pages.yml` deploys the static site to GitHub Pages when pushed to `main`. In repository Settings → Pages, select **GitHub Actions** as the build and deployment source if GitHub Pages is not already enabled.

## Security and limitations
- API keys are entered at runtime and are never committed to this repository.
- If you choose to remember the key, it is stored in this browser's localStorage. Do not do this on shared devices.
- Your API provider must permit browser CORS requests. For providers that block browser requests, a server-side proxy is required.
- The avatar has no consciousness or biological sensory system. All impact, pain-like feedback, integrity and stress are synthetic variables.
- Camera access requires HTTPS and explicit browser permission. A still image is sent only when the user chooses to send it; the model/provider must support image input.
