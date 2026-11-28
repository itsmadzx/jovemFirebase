import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';
import { IonicModule, IonicRouteStrategy } from '@ionic/angular/lazy';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { AcessibilidadeComponent } from './acessibilidade/acessibilidade.component';

//importações do SDK Modular do Firebase
import { initializeApp, provideFirebaseApp } from '@angular/fire/app'; //função para inicializar o app Firebase
import { getFirestore, provideFirestore } from '@angular/fire/firestore'; //funções para o Firestore
import { environment } from '../environments/environment'; //suas configurações do ambiente
import { getAuth, provideAuth } from '@angular/fire/auth'; //login e cadastro

import { provideHttpClient } from '@angular/common/http'; //import pra ia



@NgModule({
  declarations: [AppComponent, AcessibilidadeComponent],
  imports: [BrowserModule, IonicModule.forRoot(), AppRoutingModule],

  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideFirebaseApp(() => initializeApp(environment.firebaseConfig)),
    provideAuth(() => getAuth()),
    provideHttpClient(), //necessário para o chatbot e para as vagas externas
    //provisão do firestore
    provideFirestore(() => getFirestore())
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
