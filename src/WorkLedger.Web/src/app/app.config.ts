import {
  ApplicationConfig,
  importProvidersFrom,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { MsalModule } from '@azure/msal-angular';
import {
  msalGuardConfig,
  msalInstanceFactory,
  msalInterceptorConfig
} from './core/msal-config';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';
import { workLedgerAuthInterceptor } from './core/workledger-auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([workLedgerAuthInterceptor])),
    provideAnimations(),
    provideAppInitializer(() => inject(AuthService).initialize()),
    importProvidersFrom(
      MsalModule.forRoot(
        msalInstanceFactory(),
        msalGuardConfig,
        msalInterceptorConfig
      )
    )
  ]
};
