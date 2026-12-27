import { createEnvironmentInjector, EnvironmentInjector, importProvidersFrom } from '@angular/core';
import { MsalModule, MsalService } from '@azure/msal-angular';
import { InteractionRequiredAuthError, InteractionType, PublicClientApplication } from '@azure/msal-browser';
import { workLedgerApiBaseUrl, workLedgerApiScope } from './msal-config';

export function createMsalService(parent: EnvironmentInjector): MsalService {
  const redirectUri = window.location.origin;
  const instance = new PublicClientApplication({
    auth: {
      clientId: '16096503-1021-45ed-a8a5-69534c00989f',
      authority: 'https://login.microsoftonline.com/7ada774b-a422-4f34-b1f7-f9b5d8e749e9',
      redirectUri,
      postLogoutRedirectUri: redirectUri
    },
    cache: {
      cacheLocation: 'sessionStorage'
    },
    system: {
      loggerOptions: {
        loggerCallback: (logLevel: number, message: string) => {
          if (logLevel >= 2) {
            console.debug(message);
          }
        },
        piiLoggingEnabled: false
      }
    }
  });
  const injector = createEnvironmentInjector([
    importProvidersFrom(MsalModule.forRoot(
      instance,
      { interactionType: InteractionType.Redirect, authRequest: { scopes: [workLedgerApiScope] } },
      {
        interactionType: InteractionType.Redirect,
        protectedResourceMap: new Map([[`${workLedgerApiBaseUrl}/*`, [workLedgerApiScope]]])
      }
    ))
  ], parent);
  return injector.get(MsalService);
}

export function isInteractionRequired(error: unknown): boolean {
  return error instanceof InteractionRequiredAuthError;
}
