import { openSubmission } from './submission';

const item = (relationships: object) => ({ type: 'reviewSubmissionItems', relationships });
const versionItem = (id: string) =>
  item({ appStoreVersion: { data: { type: 'appStoreVersions', id } } });

/** App Store Connect with at most one submission that is not submitted yet, which has these items. */
function appStoreConnect(items?: object[]) {
  const posted: string[] = [];
  const api = async (method: string, path: string) => {
    if (method === 'POST') {
      // Apple refuses a second open submission
      if (path === '/v1/reviewSubmissions' && items) throw new Error('409');
      posted.push(path);
      return { data: { id: 'new' } };
    }
    if (path.startsWith('/v1/reviewSubmissions?')) return { data: items ? [{ id: 'open' }] : [] };
    if (path.startsWith('/v1/reviewSubmissions/open/items')) return { data: items };
    throw new Error(`Unexpected ${method} ${path}`);
  };
  return { api, posted };
}

test('makes a submission with the version in it', async () => {
  const { api, posted } = appStoreConnect();

  expect(await openSubmission(api, 'app', 'version')).toBe('new');
  expect(posted).toEqual(['/v1/reviewSubmissions', '/v1/reviewSubmissionItems']);
});

test('goes on with an empty submission that an earlier try left', async () => {
  const { api, posted } = appStoreConnect([]);

  expect(await openSubmission(api, 'app', 'version')).toBe('open');
  expect(posted).toEqual(['/v1/reviewSubmissionItems']);
});

test('does not add the version twice', async () => {
  const { api, posted } = appStoreConnect([versionItem('version')]);

  expect(await openSubmission(api, 'app', 'version')).toBe('open');
  expect(posted).toEqual([]);
});

test.each([
  ['another version', versionItem('older')],
  ['something that is no version', item({ appEvent: { data: { type: 'appEvents', id: 'x' } } })],
])('never submits %s along with it', async (_, other) => {
  const { api, posted } = appStoreConnect([versionItem('version'), other]);

  await expect(openSubmission(api, 'app', 'version')).rejects.toThrow(/App Store Connect/);
  expect(posted).toEqual([]);
});
