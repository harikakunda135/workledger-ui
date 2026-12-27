export const workLedgerApiBaseUrl = 'https://app-wldemoloidca-api-dev.azurewebsites.net';
export const workLedgerApiApplicationId = 'f34aadcf-7dd4-4b70-aa79-83351017c9e0';
export const workLedgerApiScope =
  `api://${workLedgerApiApplicationId}/access_as_user`;

export const loginRequest = {
  scopes: [workLedgerApiScope]
};
