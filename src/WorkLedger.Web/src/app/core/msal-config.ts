import { InjectionToken } from '@angular/core';
import { InteractionType, IPublicClientApplication, PublicClientApplication } from '@azure/msal-browser';
import { MsalGuardConfiguration } from '@azure/msal-angular';

export const msalConfig = {
  auth: {
    clientId: '16096503-1021-45ed-a8a5-69534c00989f',
    authority: 'https://login.microsoftonline.com/7ada774b-a422-4f34-b1f7-f9b5d8e749e9',
    redirectUri: 'http://localhost:4200',
    postLogoutRedirectUri: 'http://localhost:4200'
  },
  cache: {
    cacheLocation: 'sessionStorage',
    storeAuthStateInCookie: false
  },
  system: {
    loggerOptions: {
      loggerCallback: (logLevel: any, message: string, piiEnabled: boolean) => {
        // Only log errors in production
        if (logLevel >= 2) {
          console.debug(message);
        }
      },
      piiLoggingEnabled: false
    }
  }
};

export function msalInstanceFactory(): IPublicClientApplication {
  return new PublicClientApplication(msalConfig);
}

export const msalGuardConfig: MsalGuardConfiguration = {
  interactionType: InteractionType.Redirect,
  authRequest: {
    scopes: ['api://f34aadcf-7dd4-4b70-aa79-83351017c9e0/access_as_user']
  }
};

export const loginRequest = {
  scopes: ['openid', 'profile', 'email', 'api://f34aadcf-7dd4-4b70-aa79-83351017c9e0/access_as_user']
};
