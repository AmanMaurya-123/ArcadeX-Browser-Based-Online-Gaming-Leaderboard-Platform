import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { loadConfig } from './firebase-config';

export interface FirebaseConnection {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

// Reuse the public web configuration of the existing ArcadeX project.
// Firestore access is controlled by authentication and firestore.rules.
export async function connectFirebase(): Promise<FirebaseConnection | null> {
  const config = await loadConfig();
  if (!config) return null;

  const app = initializeApp(config);
  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}
