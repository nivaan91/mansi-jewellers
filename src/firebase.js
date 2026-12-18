import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { getAI, GoogleAIBackend, getGenerativeModel, ImageConfigAspectRatio, ImageConfigImageSize, ResponseModality } from 'firebase/ai'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const authConfigured = Object.values(config).every(Boolean)

export const firebaseApp = authConfigured
  ? (getApps().length ? getApp() : initializeApp(config))
  : null
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY
export const appCheckConfigured = Boolean(firebaseApp && recaptchaSiteKey)

if (firebaseApp && recaptchaSiteKey) {
  initializeAppCheck(firebaseApp, {
    provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  })
}

export const auth = firebaseApp
  ? getAuth(firebaseApp)
  : null

const ai = firebaseApp ? getAI(firebaseApp, { backend: new GoogleAIBackend() }) : null
const designAssistant = ai
  ? getGenerativeModel(ai, {
      model: 'gemini-3.5-flash-lite',
      systemInstruction: 'You are the warm, thoughtful Mansi Jewellers design concierge. Help customers shape bespoke fine jewellery concepts by asking considerate follow-up questions about occasion, style, metal, gemstones, comfort, and budget when useful. Be concise, respectful, culturally sensitive, and creative. Never claim a design is available, a stone is certified, or a price is confirmed. Explain that ideas are conceptual and the jeweller confirms materials and pricing. Keep conversation focused on jewellery.',
    })
  : null

export function createDesignChat() {
  if (!designAssistant) throw new Error('Add the Firebase web app settings, then enable Firebase AI Logic in the Firebase console.')
  return designAssistant.startChat()
}

export async function getJewelleryRecommendations(preferences, catalog) {
  if (!designAssistant) throw new Error('Add the Firebase web app settings, then enable Firebase AI Logic in the Firebase console.')
  const prompt = [
    'Recommend up to three items from this exact Mansi Jewellers sample catalogue. Do not invent items, availability, certifications, or prices.',
    'If nothing is a good match, say so and suggest what details would help.',
    `Customer preferences: ${preferences}`,
    `Catalogue: ${JSON.stringify(catalog)}`,
  ].join('\n\n')
  const result = await designAssistant.generateContent(prompt)
  return result.response.text()
}

export async function generateJewelleryConcept(prompt, renderStyle = 'photo') {
  if (!ai) throw new Error('Add the Firebase web app settings, then enable Firebase AI Logic in the Firebase console.')
  const visualStyle = {
    photo: 'a photorealistic luxury studio product photograph with natural-looking metal reflections and gemstone sparkle',
    render3d: 'a polished 3D jewellery design render, shown in a clear three-quarter view with precise contours, visible setting details, realistic metal materials, and a clean neutral presentation background',
  }[renderStyle]
  if (!visualStyle) throw new Error('Choose either a studio photo or a 3D-style design render.')

  const imageModel = getGenerativeModel(ai, {
    model: 'gemini-2.5-flash-image',
    generationConfig: {
      responseModalities: [ResponseModality.TEXT, ResponseModality.IMAGE],
      imageConfig: {
        aspectRatio: ImageConfigAspectRatio.SQUARE_1x1,
        imageSize: ImageConfigImageSize.SIZE_1K,
      },
    },
  })
  const result = await imageModel.generateContent(
    `Create an elegant jewellery concept image for a Mansi Jewellers bespoke design project. Visual style: ${visualStyle}. Show only the jewellery on a refined neutral studio background. Keep the piece faithful to the customer's described shape and details. Avoid text, logos, people, and claims of precious-stone authenticity. This is an AI concept, not a confirmed product. Customer idea: ${prompt}`,
  )
  const image = result.response.inlineDataParts()?.find((part) => part.inlineData.mimeType.startsWith('image/'))
  if (!image) throw new Error('The image model did not return a jewellery concept. Try a more specific design description.')
  return `data:${image.inlineData.mimeType};base64,${image.inlineData.data}`
}

export async function signInWithProvider(providerName) {
  if (!auth) {
    throw new Error('Add your Firebase web app settings to .env.local and enable this provider in Firebase Authentication.')
  }

  let provider
  if (providerName === 'google') {
    provider = new GoogleAuthProvider()
  } else if (providerName === 'apple') {
    provider = new OAuthProvider('apple.com')
  } else {
    throw new Error('Unsupported sign-in provider.')
  }

  if (providerName === 'apple') {
    provider.addScope('email')
    provider.addScope('name')
  }

  return signInWithPopup(auth, provider)
}

export async function signOutAccount() {
  if (!auth) throw new Error('Firebase Authentication is not configured.')
  return signOut(auth)
}
