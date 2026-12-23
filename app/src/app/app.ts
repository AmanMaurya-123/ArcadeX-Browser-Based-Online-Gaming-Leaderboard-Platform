import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DataService } from './data.service';
@Component({selector:'app-root',imports:[RouterOutlet,RouterLink,RouterLinkActive,FormsModule],templateUrl:'./app.html'})
export class App {
 data=inject(DataService);router=inject(Router);collapsed=signal(false);search='';
 goSearch(){void this.router.navigate(['/catalog'],{queryParams:{q:this.search}});}
}
