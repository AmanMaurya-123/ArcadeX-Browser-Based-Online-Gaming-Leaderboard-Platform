# ArcadeX — Angular Implementation Guide

Modern Angular (v17+/v18+ standalone components, Signals, and `@for`/`@if` control flow) implementation for the **ArcadeX** Home and Games Catalog screens, including the reusable `GameCardComponent` with muted looping gameplay video previews on hover.

---

## 1. Game Data Model (`game.model.ts`)

```ts
export type GameGenre =
  | 'Action'
  | 'Racing'
  | 'Adventure'
  | 'Puzzle'
  | 'Sports'
  | 'Arcade'
  | 'Simulation'
  | 'Strategy';

export interface GameItem {
  id: string;
  title: string;
  genre: GameGenre;
  subtitle: string;
  rating: number;
  thumbnail: string;
  previewVideoUrl?: string; // Optional MP4/WebM; falls back to procedural canvas stream
  isFeatured?: boolean;
  isNew?: boolean;
  description?: string;
}
```

---

## 2. Hover Gameplay Preview Directive (`game-preview.directive.ts`)

Handles `mouseenter` / `focusin` to replace the static thumbnail with a muted, looping `<video>` (using `previewVideoUrl` if provided, or a procedural `canvas.captureStream(30)` gameplay loop as a self-contained fallback) and restores the thumbnail on `mouseleave` / `focusout`.

```ts
import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  Renderer2,
  signal,
} from '@angular/core';
import { GameGenre } from './game.model';

@Directive({
  selector: '[axGamePreview]',
  standalone: true,
  exportAs: 'axGamePreview',
})
export class GamePreviewDirective implements OnDestroy {
  @Input({ required: true }) genre!: GameGenre;
  @Input() previewVideoUrl?: string;

  readonly isPreviewing = signal(false);

  private rafId: number | null = null;
  private stream: MediaStream | null = null;
  private startTime = 0;

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2
  ) {}

  @HostListener('mouseenter')
  @HostListener('focusin')
  startPreview(): void {
    if (this.isPreviewing()) return;
    this.isPreviewing.set(true);

    const video = this.el.nativeElement.querySelector('video');
    const canvas = this.el.nativeElement.querySelector('canvas');
    if (!video || !canvas) return;

    if (this.previewVideoUrl) {
      video.src = this.previewVideoUrl;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      void video.play().catch(() => {});
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    this.startTime = performance.now();
    const render = (now: number) => {
      const t = (now - this.startTime) / 1000;
      this.drawGenreFrame(ctx, canvas.width, canvas.height, this.genre, t);
      this.rafId = requestAnimationFrame(render);
    };
    this.drawGenreFrame(ctx, canvas.width, canvas.height, this.genre, 0);
    this.rafId = requestAnimationFrame(render);

    if (typeof canvas.captureStream === 'function') {
      try {
        this.stream = canvas.captureStream(30);
        video.srcObject = this.stream;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        void video.play().catch(() => {
          this.renderer.addClass(canvas, 'opacity-100');
        });
      } catch {
        this.renderer.addClass(canvas, 'opacity-100');
      }
    }
  }

  @HostListener('mouseleave')
  @HostListener('focusout')
  stopPreview(): void {
    if (!this.isPreviewing()) return;
    this.isPreviewing.set(false);

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    const video = this.el.nativeElement.querySelector('video');
    const canvas = this.el.nativeElement.querySelector('canvas');

    if (video) {
      video.pause();
      video.srcObject = null;
      video.removeAttribute('src');
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (canvas) {
      this.renderer.removeClass(canvas, 'opacity-100');
    }
  }

  private drawGenreFrame(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    genre: GameGenre,
    t: number
  ): void {
    ctx.fillStyle = '#0A0E18';
    ctx.fillRect(0, 0, w, h);

    if (genre === 'Racing') {
      const horizon = h * 0.42;
      const grad = ctx.createLinearGradient(0, 0, 0, horizon);
      grad.addColorStop(0, '#0F131D');
      grad.addColorStop(1, '#3F008E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, horizon);

      ctx.strokeStyle = 'rgba(76, 215, 246, 0.55)';
      ctx.lineWidth = 1.5;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 10, horizon);
        ctx.lineTo(w / 2 + i * 70, h);
        ctx.stroke();
      }
      const carX = w / 2 + Math.sin(t * 2.4) * 58;
      ctx.fillStyle = '#7C3AED';
      ctx.fillRect(carX - 28, h * 0.78 - 12, 56, 24);
      ctx.fillStyle = '#4CD7F6';
      ctx.fillRect(carX - 20, h * 0.78 - 6, 40, 6);
    } else {
      ctx.strokeStyle = '#4CD7F6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 28 + Math.sin(t * 4) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ngOnDestroy(): void {
    this.stopPreview();
  }
}
```

---

## 3. Reusable Game Card (`game-card.component.ts`)

```ts
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameItem } from './game.model';
import { GamePreviewDirective } from './game-preview.directive';

@Component({
  selector: 'ax-game-card',
  standalone: true,
  imports: [RouterLink, GamePreviewDirective],
  template: `
    <a
      [routerLink]="['/game', game().id]"
      axGamePreview
      #preview="axGamePreview"
      [genre]="game().genre"
      [previewVideoUrl]="game().previewVideoUrl"
      class="group h-full rounded-md bg-surface-container border border-outline-variant overflow-hidden flex flex-col hover:bg-surface-container-high hover:border-primary-container hover:-translate-y-1 transition-transform duration-state-change ease-state-change"
    >
      <div class="relative aspect-video overflow-hidden">
        <img
          [src]="game().thumbnail"
          [alt]="game().title"
          class="w-full h-full object-cover transition-opacity duration-state-change"
          [class.opacity-0]="preview.isPreviewing()"
        />

        <canvas
          width="480"
          height="270"
          aria-hidden="true"
          class="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-state-change pointer-events-none"
        ></canvas>

        <video
          muted
          loop
          playsinline
          aria-hidden="true"
          class="absolute inset-0 w-full h-full object-cover transition-opacity duration-state-change pointer-events-none"
          [class.opacity-100]="preview.isPreviewing()"
          [class.opacity-0]="!preview.isPreviewing()"
        ></video>

        <!-- Play Overlay -->
        <div
          class="absolute inset-0 z-10 bg-surface-dim/40 transition-opacity duration-state-change pointer-events-none flex items-center justify-center"
          [class.opacity-100]="preview.isPreviewing()"
          [class.opacity-0]="!preview.isPreviewing()"
        >
          <span class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container border border-secondary shadow-lg">
            <span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>
          </span>
          <span class="absolute bottom-2 left-2 px-gutter-sm py-gutter-xs rounded-full bg-surface-dim text-secondary font-label text-label-sm inline-flex items-center gap-gutter-xs border border-outline-variant">
            <span class="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
            <span>Preview</span>
          </span>
        </div>

        @if (game().isNew) {
          <span class="absolute top-2 left-2 z-20 px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">
            New
          </span>
        }

        <span class="absolute top-2 right-2 z-20 px-gutter-sm py-gutter-xs rounded-full bg-surface-dim text-secondary font-mono text-label-sm tabular-nums">
          {{ game().rating }} ★
        </span>
      </div>

      <div class="p-gutter-sm flex flex-col gap-gutter-xs">
        <h3 class="font-title text-title-md text-on-surface group-hover:text-primary transition-colors">
          {{ game().title }}
        </h3>
        <p class="text-body-sm text-on-surface-variant">
          {{ game().subtitle }}
        </p>
      </div>
    </a>
  `,
})
export class GameCardComponent {
  readonly game = input.required<GameItem>();
}
```

---

## 4. Home & Games Catalog Usage

### `HomeComponent` (`home.component.ts`)
```ts
import { Component, signal } from '@angular/core';
import { GameCardComponent } from '../shared/game-card.component';
import { GameItem } from '../shared/game.model';

@Component({
  selector: 'ax-home',
  standalone: true,
  imports: [GameCardComponent],
  template: `
    <main class="flex-1 min-w-0 p-gutter-md lg:p-gutter-lg flex flex-col gap-section">
      <section aria-labelledby="popular-heading" class="flex flex-col gap-gutter-md">
        <h2 id="popular-heading" class="font-headline text-headline-md text-on-surface">
          Popular Games
        </h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-gutter-md items-stretch">
          @for (game of popularGames(); track game.id) {
            <ax-game-card [game]="game" />
          }
        </div>
      </section>
    </main>
  `,
})
export class HomeComponent {
  readonly popularGames = signal<GameItem[]>([
    {
      id: 'apex-strikers-3d',
      title: 'Apex Strikers 3D',
      genre: 'Sports',
      subtitle: 'Sports · 42K plays',
      rating: 4.8,
      thumbnail: 'assets/images/game_apex_strikers.jpg',
    },
    {
      id: 'mech-grid-tactics',
      title: 'Mech Grid Tactics',
      genre: 'Strategy',
      subtitle: 'Strategy · 31K plays',
      rating: 4.7,
      thumbnail: 'assets/images/game_mech_tactics.jpg',
    },
  ]);
}
```

### `GamesCatalogComponent` (`games-catalog.component.ts`)
```ts
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GameCardComponent } from '../shared/game-card.component';
import { GameGenre, GameItem } from '../shared/game.model';

@Component({
  selector: 'ax-games-catalog',
  standalone: true,
  imports: [FormsModule, GameCardComponent],
  template: `
    <main class="flex-1 min-w-0 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-lg">
      <div class="flex flex-col md:flex-row gap-gutter-md justify-between">
        <input
          type="search"
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          placeholder="Filter by title or keyword..."
          class="h-10 px-gutter-md rounded-md bg-surface-container border border-outline-variant text-body-md text-on-surface"
        />
        <span class="font-mono text-mono-md text-secondary tabular-nums">
          Showing {{ filteredGames().length }} of {{ allGames().length }} titles
        </span>
      </div>

      <div class="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
        <button
          type="button"
          (click)="activeGenre.set('all')"
          class="shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-lg"
          [class]="activeGenre() === 'all' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container border border-outline-variant text-on-surface-variant'"
        >
          All
        </button>
        @for (genre of genres; track genre) {
          <button
            type="button"
            (click)="activeGenre.set(genre)"
            class="shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-lg"
            [class]="activeGenre() === genre ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container border border-outline-variant text-on-surface-variant'"
          >
            {{ genre }}
          </button>
        }
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-gutter-md items-stretch">
        @for (game of filteredGames(); track game.id) {
          <ax-game-card [game]="game" />
        }
      </div>
    </main>
  `,
})
export class GamesCatalogComponent {
  readonly genres: GameGenre[] = [
    'Action',
    'Racing',
    'Adventure',
    'Puzzle',
    'Sports',
    'Arcade',
    'Simulation',
    'Strategy',
  ];

  readonly activeGenre = signal<GameGenre | 'all'>('all');
  readonly searchQuery = signal('');
  readonly allGames = signal<GameItem[]>([]);

  readonly filteredGames = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const genre = this.activeGenre();
    return this.allGames().filter((g) => {
      const matchGenre = genre === 'all' || g.genre === genre;
      const matchQuery =
        !q || g.title.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q);
      return matchGenre && matchQuery;
    });
  });
}
```
