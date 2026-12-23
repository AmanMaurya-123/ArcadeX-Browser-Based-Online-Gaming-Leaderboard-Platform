import { Component, input, signal, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameItem } from './game.model';
@Component({selector:'ax-game-card',imports:[RouterLink],template:`
<article class="game-card" (mouseenter)="start()" (mouseleave)="stop()">
 <a [routerLink]="['/game',game().id]" (focus)="start()" (blur)="stop()">
  <div class="thumbnail"><img [src]="game().thumbnail" [alt]="game().title" loading="lazy">
   @if(active() && game().previewVideoUrl){<video [src]="game().previewVideoUrl" autoplay muted loop playsinline preload="none" (error)="stop()"></video><span class="badge below">Preview</span>}
   @else if(active()){<div class="mock-preview" aria-hidden="true"><span></span><i></i><b>Concept preview</b></div>}
   @if(game().isNew){<span class="badge">NEW</span>}<span class="play-overlay">▶</span>
  </div><div class="game-text"><h3>{{game().title}}</h3><small>{{game().genre}}</small></div>
 </a>
 <button class="preview-button" type="button" (click)="active()?stop():start(true)" [attr.aria-pressed]="active()">{{active()?'Stop':'Preview'}}</button>
</article>`})
export class GameCard implements OnDestroy {
 game=input.required<GameItem>(); active=signal(false);
 start(explicit=false){if(explicit || !matchMedia('(prefers-reduced-motion: reduce)').matches)this.active.set(true);}
 stop(){this.active.set(false);}
 ngOnDestroy(){this.stop();}
}
