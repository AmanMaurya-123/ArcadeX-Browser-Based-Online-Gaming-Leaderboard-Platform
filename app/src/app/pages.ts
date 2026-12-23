import { Component, computed, inject, signal, effect } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { GameCard } from './game-card';
import { DataService, Score } from './data.service';
import { genres, GameItem, GameGenre } from './game.model';

@Component({imports:[GameCard,RouterLink],template:`
<h1>Discover your next game</h1><p>Instant browser gaming. Find a new challenge.</p>
<div class="pills">@for(genre of genres;track genre){<a routerLink="/catalog" [queryParams]="{genre:genre}">{{genre}}</a>}</div>
<h2>Featured games</h2><div class="featured">@for(game of featured();track game.id){<ax-game-card [game]="game"/>}</div>
<h2>Popular games</h2><div class="grid">@for(game of data.games();track game.id){<ax-game-card [game]="game"/>}</div>
<h2>Newly added</h2><div class="grid">@for(game of newest();track game.id){<ax-game-card [game]="game"/>}</div>
<h2>Recently played</h2><div class="grid">@for(game of recent();track game.id){<ax-game-card [game]="game"/>}@empty{<p>Play a game to see it here.</p>}</div>`})
export class HomePage{data=inject(DataService);genres=genres;featured=computed(()=>this.data.games().filter(g=>g.featured));newest=computed(()=>this.data.games().filter(g=>g.isNew));recent=computed(()=>this.data.games().filter(g=>this.data.history().includes(g.id)));}

@Component({imports:[GameCard,FormsModule],template:`
<h1>Games catalog</h1><div class="toolbar"><input type="search" placeholder="Filter by title or genre" aria-label="Filter games" [ngModel]="search()" (ngModelChange)="search.set($event)"><select aria-label="Sort games" [ngModel]="sort()" (ngModelChange)="sort.set($event)"><option value="featured">Featured</option><option value="title">Title A–Z</option><option value="new">Newest</option></select></div>
<div class="pills"><button [class.selected]="genre()==='all'" (click)="genre.set('all')">All</button>@for(g of genres;track g){<button [class.selected]="genre()===g" (click)="genre.set(g)">{{g}}</button>}</div>
<p>Showing {{filtered().length}} of {{data.games().length}} games</p><div class="grid">@for(g of filtered();track g.id){<ax-game-card [game]="g"/>}@empty{<p>No games match your search.</p>}</div>`})
export class CatalogPage{data=inject(DataService);route=inject(ActivatedRoute);genres=genres;genre=signal('all');search=signal('');sort=signal('featured');
 constructor(){this.route.queryParamMap.subscribe(p=>{this.genre.set(p.get('genre')||'all');this.search.set(p.get('q')||'');});}
 filtered=computed(()=>this.data.games().filter(g=>(this.genre()==='all'||this.genre()===g.genre)&&[g.title,g.genre].join(' ').toLowerCase().includes(this.search().toLowerCase())).sort((a,b)=>this.sort()==='title'?a.title.localeCompare(b.title):this.sort()==='new'?Number(b.isNew)-Number(a.isNew):Number(b.featured)-Number(a.featured)));}

@Component({imports:[RouterLink,GameCard],template:`
<a routerLink="/catalog">← All games</a>
@if(game();as g){<div class="player" #stage>
 @if(frame()){<iframe [src]="frame()" title="Game player" sandbox="allow-scripts allow-pointer-lock" allowfullscreen></iframe>}
 @else{<img [src]="g.thumbnail" [alt]="g.title"><div class="player-overlay"><span class="eyebrow">HTML5 browser games</span><h1>{{g.title}}</h1><button class="primary" (click)="launch(g)" [disabled]="!g.gameUrl">▶ {{g.gameUrl?'Launch game now':'Coming soon'}}</button></div>}
</div><div class="toolbar"><h1>{{g.title}}</h1><button (click)="favorite(g)">{{data.favorites().includes(g.id)?'♥ Saved':'♡ Favorite'}}</button><button (click)="stage.requestFullscreen()">Fullscreen</button></div>
<p role="status">{{message()}}</p><section class="panel"><h2>How to play</h2><p>{{g.description}}</p><p>Genre: {{g.genre}}</p></section>
<section class="panel"><h2>Top scores</h2><table><thead><tr><th>Rank</th><th>Player</th><th>Score</th></tr></thead><tbody>@for(s of scores();track $index){<tr><td>{{$index+1}}</td><td>{{s.name}}</td><td>{{s.score}}</td></tr>}@empty{<tr><td colspan="3">No verified scores yet.</td></tr>}</tbody></table></section>
<h2>Related games</h2><div class="grid">@for(other of related();track other.id){<ax-game-card [game]="other"/>}</div>
}@else{<h1>Game not found</h1>}`})
export class DetailPage{data=inject(DataService);route=inject(ActivatedRoute);router=inject(Router);sanitizer=inject(DomSanitizer);id=signal('');game=computed(()=>this.data.games().find(g=>g.id===this.id()));related=computed(()=>this.data.games().filter(g=>g.id!==this.id()).slice(0,4));frame=signal<SafeResourceUrl|null>(null);scores=signal<Score[]>([]);message=signal('');
 constructor(){this.route.paramMap.subscribe(p=>{this.id.set(p.get('id')||'');this.frame.set(null);});effect(cleanup=>{const id=this.id();if(!id||!this.data.connected())return;cleanup(this.data.scores(id,s=>this.scores.set(s)));});}
 async launch(g:GameItem){try{const url=new URL(g.gameUrl,location.origin);if(url.protocol!=='https:'&&url.origin!==location.origin)throw Error('Game URLs must use HTTPS.');this.frame.set(this.sanitizer.bypassSecurityTrustResourceUrl(url.href));await this.data.played(g);}catch(e){this.message.set(String(e));}}
 async favorite(g:GameItem){if(!this.data.user()){await this.router.navigate(['/auth']);return;}try{await this.data.toggleFavorite(g);}catch(e){this.message.set(String(e));}}
}

@Component({imports:[FormsModule,RouterLink],template:`
<div class="auth-wrap"><section class="panel auth"><h1>Welcome to ArcadeX</h1><p>Save favorites and track your high scores.</p>
<div class="tabs"><button [class.selected]="!register()" (click)="register.set(false)">Sign in</button><button [class.selected]="register()" (click)="register.set(true)">Create account</button></div>
<form (ngSubmit)="submit()">@if(register()){<label>Display name<input name="displayName" [(ngModel)]="name" required maxlength="40" autocomplete="nickname"></label>}
<label>Email address<input type="email" [(ngModel)]="email" name="email" required autocomplete="email"></label><label>Password<input [type]="showPassword()?'text':'password'" name="password" [(ngModel)]="password" minlength="6" required [autocomplete]="register()?'new-password':'current-password'"></label><button type="button" (click)="showPassword.set(!showPassword())">{{showPassword()?'Hide':'Show'}} password</button>
<button class="primary" type="submit" [disabled]="busy()||!data.connected()">{{register()?'Create account':'Sign in'}}</button></form>
<button (click)="reset()">Forgot password?</button><p role="status">{{message()}}</p><a routerLink="/">Back to games</a></section></div>`})
export class AuthPage{data=inject(DataService);router=inject(Router);register=signal(false);showPassword=signal(false);busy=signal(false);message=signal('');email='';password='';name='';
 async submit(){this.busy.set(true);this.message.set('');try{if(this.register())await this.data.register(this.email,this.password,this.name.trim());else await this.data.login(this.email,this.password);await this.router.navigate(['/profile']);}catch(e){this.message.set(String(e));}finally{this.busy.set(false);}}
 async reset(){try{if(!this.email)throw Error('Enter your email first.');await this.data.reset(this.email);this.message.set('If the email is registered, reset instructions will be sent.');}catch(e){this.message.set(String(e));}}
}

@Component({imports:[RouterLink,GameCard],template:`
@if(data.user();as user){<div class="panel profile"><div class="avatar">{{(user.displayName||'P').slice(0,1).toUpperCase()}}</div><div><h1>{{user.displayName||'Player'}}</h1><p>ArcadeX member</p></div><button (click)="logout()">Sign out</button></div>
<div class="stats"><div class="panel"><strong>{{data.history().length}}</strong><p>Recently played</p></div><div class="panel"><strong>{{data.favorites().length}}</strong><p>Favorites</p></div></div>
<h2 id="favorites">Saved games</h2><div class="grid">@for(g of favorites();track g.id){<ax-game-card [game]="g"/>}@empty{<p>No favorites yet.</p>}</div>
<h2 id="history">Recently played</h2><div class="grid">@for(g of history();track g.id){<ax-game-card [game]="g"/>}@empty{<p>No play history yet.</p>}</div>
<h2>Achievements & rankings</h2><p>Verified game scores and achievement tracking will appear when games support them.</p>
}@else{<h1>Player profile</h1><p>Sign in to access saved games and history.</p><a class="primary" routerLink="/auth">Sign in</a>}`})
export class ProfilePage{data=inject(DataService);router=inject(Router);favorites=computed(()=>this.data.games().filter(g=>this.data.favorites().includes(g.id)));history=computed(()=>this.data.games().filter(g=>this.data.history().includes(g.id)));async logout(){await this.data.logout();await this.router.navigate(['/']);}}

@Component({imports:[FormsModule,RouterLink],template:`
<h1>Platform management</h1>@if(data.admin()){<div class="stats"><div class="panel"><strong>{{data.games().length}}</strong><p>Catalog games</p></div><div class="panel"><strong>{{genres.length}}</strong><p>Categories</p></div><div class="panel"><strong>{{published()}}</strong><p>Playable games</p></div></div>
<div class="toolbar"><h2>Games management</h2><button class="primary" (click)="newGame()">Add new game</button><button (click)="seed()">Initialize concept catalog</button></div>
@if(editing()){<form class="panel" (ngSubmit)="save()"><label>Game ID<input name="id" [(ngModel)]="draft.id" required pattern="[a-z0-9-]+" [readonly]="existing()"></label><label>Title<input name="title" [(ngModel)]="draft.title" required></label><label>Genre<select name="genre" [(ngModel)]="draft.genre">@for(genre of genres;track genre){<option>{{genre}}</option>}</select></label><label>Description<textarea name="description" [(ngModel)]="draft.description"></textarea></label><label>Thumbnail URL<input name="thumbnail" [(ngModel)]="draft.thumbnail" required></label><label>Gameplay preview MP4/WebM URL<input name="preview" [(ngModel)]="draft.previewVideoUrl"></label><label>Game URL (HTTPS or local)<input name="gameUrl" [(ngModel)]="draft.gameUrl"></label><label><input type="checkbox" name="featured" [(ngModel)]="draft.featured"> Featured</label><label><input type="checkbox" name="new" [(ngModel)]="draft.isNew"> New</label><div class="toolbar"><button class="primary" type="submit">Save</button><button type="button" (click)="editing.set(false)">Cancel</button></div></form>}
<div class="table-wrap"><table><thead><tr><th>Game title</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead><tbody>@for(g of data.games();track g.id){<tr><td>{{g.title}}</td><td>{{g.genre}}</td><td>{{g.gameUrl?'Playable':'Concept'}}</td><td><button (click)="edit(g)">Edit</button><button (click)="remove(g)">Delete</button></td></tr>}</tbody></table></div>
<p role="status">{{message()}}</p>
}@else{<div class="panel"><h2>Restricted admin area</h2><p>Only accounts granted admin access in Firestore can manage games.</p><a routerLink="/auth">Sign in</a></div>}`})
export class AdminPage{data=inject(DataService);genres=genres;published=computed(()=>this.data.games().filter(g=>g.gameUrl).length);editing=signal(false);existing=signal(false);message=signal('');draft=this.blank();
 private blank():GameItem{return {id:'',title:'',genre:'Arcade' as GameGenre,description:'',thumbnail:'',previewVideoUrl:'',gameUrl:'',featured:false,isNew:false};}
 newGame(){this.draft=this.blank();this.existing.set(false);this.editing.set(true);}
 edit(g:GameItem){this.draft={...g};this.existing.set(true);this.editing.set(true);}
 async save(){try{if(!/^[a-z0-9-]+$/.test(this.draft.id))throw Error('Use lowercase letters, digits and hyphens for ID.');await this.data.save(this.draft);this.editing.set(false);this.message.set('Saved.');}catch(e){this.message.set(String(e));}}
 async remove(g:GameItem){if(!confirm('Delete '+g.title+'?'))return;try{await this.data.remove(g.id);}catch(e){this.message.set(String(e));}}
 async seed(){if(!confirm('Initialize the eight sample catalog entries? This replaces matching IDs.'))return;try{await this.data.seed();this.message.set('Concept catalog initialized.');}catch(e){this.message.set(String(e));}}
}
