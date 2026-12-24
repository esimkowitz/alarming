/**
 * Submits the build that `task release` uploaded for App Store review. Only the release
 * workflow runs it, after someone approves the `production` environment.
 *
 * It talks to App Store Connect directly, with the same API key that uploads the build.
 * Not tested end to end yet: it needs the app's listing finished in App Store Connect.
 *
 * Needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 (the key file, base64), VERSION and BUILD.
 */

import { createPrivateKey, sign } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';

const env = process.env;
const ASC_KEY_ID = env.ASC_KEY_ID;
const ASC_ISSUER_ID = env.ASC_ISSUER_ID;
const ASC_KEY_P8 = env.ASC_KEY_P8;
const VERSION = env.VERSION;
const BUILD = env.BUILD;
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !ASC_KEY_P8 || !VERSION || !BUILD) {
  throw new Error('ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, VERSION and BUILD must be set');
}

const { ios } = JSON.parse(readFileSync(join(process.cwd(), 'app.json'), 'utf8')).expo;
const BUNDLE_ID: string = ios.bundleIdentifier;
const key = createPrivateKey(Buffer.from(ASC_KEY_P8, 'base64').toString('utf8'));

const base64url = (data: string | Buffer) => Buffer.from(data).toString('base64url');

/** A short-lived token, signed with the key, as App Store Connect asks for. */
function token(): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp: now + 1200, aud: 'appstoreconnect-v1' })
  );
  const input = `${header}.${payload}`;
  const signature = sign('sha256', Buffer.from(input), { key, dsaEncoding: 'ieee-p1363' });
  return `${input}.${base64url(signature)}`;
}

async function api(method: string, path: string, body?: unknown): Promise<any> {
  const response = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} failed (${response.status}): ${text}`);
  return text ? JSON.parse(text) : undefined;
}

const sleep = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

async function waitForBuild(appId: string): Promise<string> {
  for (let attempt = 0; attempt < 80; attempt++) {
    const build = (await api('GET', `/v1/builds?filter[app]=${appId}&filter[version]=${BUILD}`))
      .data[0];
    if (build?.attributes.processingState === 'VALID') return build.id;
    if (
      build?.attributes.processingState === 'FAILED' ||
      build?.attributes.processingState === 'INVALID'
    ) {
      throw new Error(
        `Apple could not process build ${BUILD}: ${build.attributes.processingState}`
      );
    }
    console.log(`  waiting for Apple to process build ${BUILD}...`);
    await sleep(30);
  }
  throw new Error(`Build ${BUILD} was not processed in time`);
}

async function main() {
  const app = (await api('GET', `/v1/apps?filter[bundleId]=${BUNDLE_ID}`)).data[0];
  if (!app) throw new Error(`No app with bundle ID ${BUNDLE_ID} in App Store Connect`);

  const buildId = await waitForBuild(app.id);

  const existing = (
    await api(
      'GET',
      `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&filter[versionString]=${VERSION}`
    )
  ).data[0];
  const version =
    existing ??
    (
      await api('POST', '/v1/appStoreVersions', {
        data: {
          type: 'appStoreVersions',
          attributes: { platform: 'IOS', versionString: VERSION },
          relationships: { app: { data: { type: 'apps', id: app.id } } },
        },
      })
    ).data;
  console.log(`  App Store version ${VERSION} ${existing ? 'found' : 'created'}`);

  await api('PATCH', `/v1/appStoreVersions/${version.id}`, {
    data: {
      type: 'appStoreVersions',
      id: version.id,
      relationships: { build: { data: { type: 'builds', id: buildId } } },
    },
  });

  const submission = (
    await api('POST', '/v1/reviewSubmissions', {
      data: {
        type: 'reviewSubmissions',
        attributes: { platform: 'IOS' },
        relationships: { app: { data: { type: 'apps', id: app.id } } },
      },
    })
  ).data;
  await api('POST', '/v1/reviewSubmissionItems', {
    data: {
      type: 'reviewSubmissionItems',
      relationships: {
        reviewSubmission: { data: { type: 'reviewSubmissions', id: submission.id } },
        appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } },
      },
    },
  });
  await api('PATCH', `/v1/reviewSubmissions/${submission.id}`, {
    data: { type: 'reviewSubmissions', id: submission.id, attributes: { submitted: true } },
  });
  console.log(`\nSubmitted ${VERSION} (${BUILD}) for App Store review.`);
}

main().catch((error) => {
  console.error(`\n✕ ${error.message}`);
  process.exit(1);
});
