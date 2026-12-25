/** What goes to App Store review together. Kept apart from submit.ts so it can be tested. */

/** Calls App Store Connect, and returns the JSON it answers with. */
export type Api = (method: string, path: string, body?: unknown) => Promise<any>;

/**
 * Returns a review submission that holds only this version. Apple allows one open submission per
 * platform, so one that an earlier try left behind is used again.
 */
export async function openSubmission(api: Api, appId: string, versionId: string): Promise<string> {
  const open = (
    await api(
      'GET',
      `/v1/reviewSubmissions?filter[app]=${appId}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`
    )
  ).data[0];

  if (open) {
    const { data: items } = await api(
      'GET',
      `/v1/reviewSubmissions/${open.id}/items?include=appStoreVersion`
    );
    const isThisVersion = (item: any) =>
      item.relationships?.appStoreVersion?.data?.id === versionId;
    if (!items.every(isThisVersion)) {
      throw new Error(
        'Something else is waiting to be submitted for review. Submit or remove it in App Store ' +
          'Connect, then run this job again.'
      );
    }
    if (items.length > 0) return open.id;
  }

  const submission =
    open ??
    (
      await api('POST', '/v1/reviewSubmissions', {
        data: {
          type: 'reviewSubmissions',
          attributes: { platform: 'IOS' },
          relationships: { app: { data: { type: 'apps', id: appId } } },
        },
      })
    ).data;
  await api('POST', '/v1/reviewSubmissionItems', {
    data: {
      type: 'reviewSubmissionItems',
      relationships: {
        reviewSubmission: { data: { type: 'reviewSubmissions', id: submission.id } },
        appStoreVersion: { data: { type: 'appStoreVersions', id: versionId } },
      },
    },
  });
  return submission.id;
}
