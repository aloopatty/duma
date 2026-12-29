import { Client } from 'appwrite';

const APPWRITE_ENDPOINT = 'https://sgp.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6b3117d80022b9e9b2c3';

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

// The Appwrite Web SDK does not currently expose ping() on Client.
// Add the documented project ping endpoint as client.ping() so the UI
// can use the requested client.ping() connectivity check.
client.ping = async () => {
  const response = await fetch(`${APPWRITE_ENDPOINT}/ping`, {
    method: 'GET',
    headers: { 'X-Appwrite-Project': APPWRITE_PROJECT_ID },
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Appwrite returned HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
  }

  return response.json().catch(() => ({}));
};

window.evenAppwriteClient = client;
