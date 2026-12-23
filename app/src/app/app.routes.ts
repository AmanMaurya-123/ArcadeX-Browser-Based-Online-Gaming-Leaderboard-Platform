import { Routes } from '@angular/router';
import { HomePage,CatalogPage,DetailPage,AuthPage,ProfilePage,AdminPage } from './pages';
export const routes: Routes = [
{path:'',component:HomePage,pathMatch:'full'},{path:'catalog',component:CatalogPage},{path:'game/:id',component:DetailPage},{path:'auth',component:AuthPage},{path:'profile',component:ProfilePage},{path:'admin',component:AdminPage},{path:'**',redirectTo:''}
];
