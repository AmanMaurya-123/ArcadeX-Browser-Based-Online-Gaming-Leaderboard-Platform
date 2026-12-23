import { Injectable, signal } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { Auth, createUserWithEmailAndPassword, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateProfile, sendPasswordResetEmail, User } from 'firebase/auth';
import { Firestore, collection, doc, getDoc, onSnapshot, setDoc, deleteDoc, serverTimestamp, Unsubscribe, query, orderBy, limit, writeBatch } from 'firebase/firestore';
import { demoGames, GameItem } from './game.model';
import { loadConfig } from './firebase-config';
import { getFirestore } from 'firebase/firestore';
export interface Score {name:string; score:number}
@Injectable({providedIn:'root'})
export class DataService {
 games = signal<GameItem[]>(demoGames); user = signal<User|null>(null);
 favorites = signal<string[]>([]); history = signal<string[]>([]); admin = signal(false);
 liveCatalog = signal(false); connected = signal(false); ready = signal(false); error = signal('');
 private auth?: Auth; private db?: Firestore; private subscriptions: Unsubscribe[] = [];
 constructor(){ void this.init(); }
 private async init(){
  try { const config=await loadConfig(); if(!config) return;
   const app=initializeApp(config); this.auth=getAuth(app); this.db=getFirestore(app);
   this.connected.set(true);
   onSnapshot(collection(this.db,'games'),s=>{this.liveCatalog.set(!s.empty); this.games.set(s.empty?demoGames:s.docs.map(d=>({...d.data(),id:d.id} as GameItem))); this.error.set('');},e=>this.error.set('Database unavailable: '+e.message));
   onAuthStateChanged(this.auth,async user=>{
    this.subscriptions.forEach(f=>f()); this.subscriptions=[]; this.user.set(user); this.admin.set(false); this.favorites.set([]); this.history.set([]);
    if(!user||!this.db)return;
    const base=doc(this.db,'users',user.uid);
    this.subscriptions.push(onSnapshot(collection(base,'favorites'),s=>this.favorites.set(s.docs.map(d=>d.id)),e=>this.error.set(e.message)));
    this.subscriptions.push(onSnapshot(query(collection(base,'history'),orderBy('playedAt','desc'),limit(30)),s=>this.history.set(s.docs.map(d=>d.id)),e=>this.error.set(e.message)));
    try {const isAdmin=(await getDoc(doc(this.db,'admins',user.uid))).exists(); if(this.user()?.uid===user.uid)this.admin.set(isAdmin);} catch {this.admin.set(false);}
   });
  }catch(e){this.error.set(String(e));}finally{this.ready.set(true);}
 }
 private requireAuth() {if(!this.auth)throw Error('Firebase is not configured.'); return this.auth;}
 private requireDb(){if(!this.db)throw Error('Firebase is not configured.');return this.db;}
 private uid(){const uid=this.user()?.uid;if(!uid)throw Error('Sign in first.');return uid;}
 async register(email:string,password:string,name:string){const credential=await createUserWithEmailAndPassword(this.requireAuth(),email,password);await updateProfile(credential.user,{displayName:name});await setDoc(doc(this.requireDb(),'users',credential.user.uid),{displayName:name,createdAt:serverTimestamp()});this.user.set(credential.user);}
 async login(email:string,password:string){await signInWithEmailAndPassword(this.requireAuth(),email,password);}
 async reset(email:string){await sendPasswordResetEmail(this.requireAuth(),email);}
 async logout(){await signOut(this.requireAuth());}
 async toggleFavorite(game:GameItem){const ref=doc(this.requireDb(),'users',this.uid(),'favorites',game.id);if(this.favorites().includes(game.id))await deleteDoc(ref);else await setDoc(ref,{createdAt:serverTimestamp()});}
 async played(game:GameItem){if(!this.user())return;await setDoc(doc(this.requireDb(),'users',this.uid(),'history',game.id),{playedAt:serverTimestamp()});}
 scores(gameId:string,cb:(scores:Score[])=>void):Unsubscribe {if(!this.db){cb([]);return ()=>{};}return onSnapshot(query(collection(this.db,'games',gameId,'scores'),orderBy('score','desc'),limit(10)),s=>cb(s.docs.map(d=>d.data() as Score)),e=>{cb([]);this.error.set(e.message);});}
 async save(game:GameItem){if(!this.admin())throw Error('Admin only');const {id,...fields}=game;await setDoc(doc(this.requireDb(),'games',id),fields);}
 async remove(id:string){if(!this.admin())throw Error('Admin only');await deleteDoc(doc(this.requireDb(),'games',id));}
 async seed(){if(!this.admin())throw Error('Admin only');const db=this.requireDb();const batch=writeBatch(db); for(const game of demoGames){const {id,...fields}=game;batch.set(doc(db,'games',id),fields);}await batch.commit();}
}
