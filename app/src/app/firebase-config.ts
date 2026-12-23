import { FirebaseOptions } from 'firebase/app';
// Web configuration is supplied at runtime from public/firebase-config.json.
// Do not put service account keys in this app.
export async function loadConfig(): Promise<FirebaseOptions | null> {
 try { const r=await fetch('firebase-config.json'); if(!r.ok) return null; const c=await r.json(); return c.projectId && c.apiKey && c.appId ? c : null; } catch { return null; }
}
