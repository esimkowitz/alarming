import type { TextInputProps } from 'react-native';

import { HeadlineInput } from './HeadlineInput';

/** The name of a code, as large as it will be when someone is sent to find it. */
export function CodeNameInput(props: TextInputProps) {
  return (
    <HeadlineInput
      size={40}
      placeholder="Kettle"
      // Has to fit on the label and in "Go and find the …"
      maxLength={24}
      autoCorrect={false}
      {...props}
    />
  );
}
