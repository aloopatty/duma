import { Client, Account, Functions, ID } from 'appwrite';

const APPWRITE_ENDPOINT = 'https://sgp.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6b3117d80022b9e9b2c3';

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

// cloud.js uses the Appwrite browser SDK constructors and ID helper.
window.Appwrite = { Client, Account, Functions, ID };

// Keep a configured client available for diagnostics and any future SDK calls.
window.evenAppwriteClient = client;
