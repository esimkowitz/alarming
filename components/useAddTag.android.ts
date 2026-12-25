import { useRouter } from 'expo-router';

/** Android has no sheet of its own, so a page of ours reads the tag. */
export function useAddTag() {
  const router = useRouter();
  return async () => router.push('/code/tag');
}
