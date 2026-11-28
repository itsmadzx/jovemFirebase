import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { EditarAvatarPage } from './editar-avatar.page';

const routes: Routes = [
  {
    path: '',
    component: EditarAvatarPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class EditarAvatarPageRoutingModule {}
