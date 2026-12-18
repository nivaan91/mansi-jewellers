# Mansi Jewellers

Responsive jewellery storefront PWA with Firebase Google and Apple sign-in.

## Run locally

```sh
npm install
cp .env.example .env.local
npm run dev
```

The storefront runs without Firebase configured. Add the Firebase web app values to `.env.local` to enable real sign-in; do not commit `.env.local`.

## Publish to GitHub Pages

The public repository deploys automatically to `https://nivaan91.github.io/mansi-jewellers/` whenever changes are pushed to `main`. The workflow is `.github/workflows/deploy.yml`; Vite uses the repository subpath for production builds and the service worker and app assets follow that base path.

The workflow builds the storefront even if Firebase is not configured. To enable Firebase authentication, App Check, and AI on the published site, add these **Actions repository variables** under **Settings → Secrets and variables → Actions → Variables**:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
VITE_RECAPTCHA_ENTERPRISE_SITE_KEY
```

These are client-side Firebase configuration values; do not add `.env.local` to Git. In Firebase, add `nivaan91.github.io` to Authentication's authorized domains and to the reCAPTCHA Enterprise key's allowed domains. The GitHub Pages site uses HTTPS, but its repository path is `/mansi-jewellers/`.

One-time setup: open **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source, and save. The session's GitHub token cannot change this repository setting automatically. Then rerun the **Deploy to GitHub Pages** workflow from the Actions tab if the first push's run failed. The resulting site is public.

## Configure customer sign-in

1. Create a Firebase project and register a **Web app** in the Firebase console.
2. Copy the web app configuration into `.env.local`:

   ```dotenv
   VITE_FIREBASE_API_KEY=your-web-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_APP_ID=your-web-app-id
   VITE_RECAPTCHA_ENTERPRISE_SITE_KEY=your-recaptcha-enterprise-site-key
   ```

3. In **Firebase Console → Authentication → Sign-in method**, enable **Google** and **Apple**.
4. Add `localhost` and the production website domain under **Authentication → Settings → Authorized domains**.
5. For Apple, configure an Apple Developer **Services ID**, Team ID, Key ID, and Sign in with Apple private key in Firebase. Add Firebase's OAuth redirect URL (`https://your-project-id.firebaseapp.com/__/auth/handler`) to the Services ID's Return URLs, and register the website domain there.
6. Restart the Vite server after editing `.env.local`, then test both providers on the production HTTPS domain as well as locally.

The Firebase web API key is used by the client SDK and is not a server secret. Restrict it in Google Cloud to the required Firebase APIs and the production website referrers. Never put the Apple private key in this app or in a `VITE_` variable; enter it only in Firebase's Apple provider settings.

### App Check for AI requests

This app initializes Firebase App Check with the **Fraud Defense (reCAPTCHA Enterprise)** provider when `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` is set. In **Firebase Console → App Check → Apps**, expand the web app and register **Fraud Defense**. Use or create a reCAPTCHA Enterprise score-based site key in the Google Cloud project, allow the website's host for that key, and enter the site key (not a secret key) in `.env.local`. For a temporary preview, the allowed host is `cb6e633b-08bf-48ab-b2dd-aac0d48861ab--5173.westus3.adcproxy.io`; replace this with the permanent production host before launch. Restart Vite after editing `.env.local`. Confirm valid requests before enforcing App Check; never expose a reCAPTCHA secret key in this client app.

## Enable the AI jewellery tools

The design concierge and catalogue recommendations use `gemini-3.5-flash-lite` through Firebase AI Logic with the Gemini Developer API. In the Firebase console, open **Build → AI Logic**, complete **Get started**, choose the **Gemini Developer API** backend, and enable the required API/model access for the project. The image concept tool uses `gemini-2.5-flash-image`; if that model is unavailable for the project or region, its error is shown in the app.

AI requests use the Firebase project configured above; no Gemini API key is stored in this app. Model usage consumes project quota and may incur charges depending on the selected backend, model availability, and Google billing settings. Review the current Firebase AI Logic and Gemini pricing/quotas before enabling this on a public site. Configure Firebase App Check and enforce it before production use.

## Google Play Store

The app already includes a PWA manifest and service worker. Publishing needs a stable HTTPS domain and a Google Play Console developer account owned by the publisher. A Play Store Trusted Web Activity can package the deployed PWA, but must be generated and signed for the publisher's Android application ID, then linked to the domain with `/.well-known/assetlinks.json`. The signing certificate fingerprint, Play Console listing, privacy policy, data-safety form, and store assets are required before submission. A temporary development preview URL is not a suitable production domain.

## Build

```sh
npm run build
npm run lint
```
