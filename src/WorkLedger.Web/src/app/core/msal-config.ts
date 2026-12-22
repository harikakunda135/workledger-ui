import { InteractionType, IPublicClientApplication, PublicClientApplication } from '@azure/msal-browser';
import { MsalGuardConfiguration, MsalInterceptorConfiguration } from '@azure/msal-angular';

export const workLedgerApiBaseUrl = 'https://app-wldemoloidca-api-dev.azurewebsites.net';
export const workLedgerApiApplicationId = 'f34aadcf-7dd4-4b70-aa79-83351017c9e0';
export const workLedgerApiScope =
  `api://${workLedgerApiApplicationId}/access_as_user`;

const redirectUri = window.location.origin;

export const msalConfig = {
  auth: {
    clientId: '16096503-1021-45ed-a8a5-69534c00989f',
    authority: 'https://login.microsoftonline.com/7ada774b-a422-4f34-b1f7-f9b5d8e749e9',
    redirectUri,
    postLogoutRedirectUri: redirectUri
  },
  cache: {
    cacheLocation: 'sessionStorage',
    storeAuthStateInCookie: false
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
};

export function msalInstanceFactory(): IPublicClientApplication {
  return new PublicClientApplication(msalConfig);
}

export const msalGuardConfig: MsalGuardConfiguration = {
  interactionType: InteractionType.Redirect,
  authRequest: {
    scopes: [workLedgerApiScope]
  }
};

export const msalInterceptorConfig: MsalInterceptorConfiguration = {
  interactionType: InteractionType.Redirect,
  protectedResourceMap: new Map([
    [`${workLedgerApiBaseUrl}/*`, [workLedgerApiScope]]
  ])
};

export const loginRequest = {
  scopes: [workLedgerApiScope]
};
