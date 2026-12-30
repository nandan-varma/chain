import { getApps, initializeApp } from "firebase/app"
import { getAuth, signInAnonymously } from "firebase/auth"
import { getDatabase } from "firebase/database"

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
} as const

const missingConfig = (
  [
    ["VITE_FIREBASE_API_KEY", firebaseConfig.apiKey],
    ["VITE_FIREBASE_AUTH_DOMAIN", firebaseConfig.authDomain],
    ["VITE_FIREBASE_DATABASE_URL", firebaseConfig.databaseURL],
    ["VITE_FIREBASE_PROJECT_ID", firebaseConfig.projectId],
    ["VITE_FIREBASE_STORAGE_BUCKET", firebaseConfig.storageBucket],
    ["VITE_FIREBASE_MESSAGING_SENDER_ID", firebaseConfig.messagingSenderId],
    ["VITE_FIREBASE_APP_ID", firebaseConfig.appId],
  ] as const
)
  .filter(([, value]) => !value?.trim())
  .map(([name]) => name)

if (missingConfig.length > 0) {
  throw new Error(
    `Missing Firebase configuration: ${missingConfig.join(", ")}. Set these variables at build time (see .env.example).`
  )
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
const database = getDatabase(app)
const auth = getAuth(app)

let signInPromise: Promise<string> | null = null

/** Signs in anonymously once per browser and resolves to the player's uid. Database rules require it. */
function ensureSignedIn(): Promise<string> {
  signInPromise ??= auth
    .authStateReady()
    .then(async () => auth.currentUser?.uid ?? (await signInAnonymously(auth)).user.uid)
    .catch((err: unknown) => {
      signInPromise = null
      throw err
    })
  return signInPromise
}

export { app, database, ensureSignedIn }
