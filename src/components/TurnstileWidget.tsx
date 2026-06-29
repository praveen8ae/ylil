"use client";

import { Turnstile } from "@marsidev/react-turnstile";

type Props = {
  siteKey: string;
  onToken: (token: string) => void;
  onClear: () => void;
};

export default function TurnstileWidget({ siteKey, onToken, onClear }: Props) {
  if (!siteKey) return null;

  return (
    <Turnstile
      siteKey={siteKey}
      onSuccess={(token) => onToken(token)}
      onExpire={onClear}
      onError={onClear}
      options={{ theme: "light" }}
    />
  );
}