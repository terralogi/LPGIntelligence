'use client';

import Script from 'next/script';
import { useEffect, useRef } from 'react';

type GoogleCredentialResponse = {
  credential?: string;
};

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: Record<string, string | number>,
      ) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleAccounts;
  }
}

export function GoogleSignInButton({
  onCredential,
  onError,
  disabled = false,
}: {
  onCredential: (credential: string) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const credentialRef = useRef(onCredential);
  const errorRef = useRef(onError);
  credentialRef.current = onCredential;
  errorRef.current = onError;

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    let attempts = 0;

    const timer = window.setInterval(() => {
      attempts += 1;
      const google = window.google;
      if (cancelled) return;
      if (!google?.accounts?.id || !containerRef.current) {
        if (attempts > 100) window.clearInterval(timer);
        return;
      }

      window.clearInterval(timer);
      google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) credentialRef.current(response.credential);
          else errorRef.current?.('Google did not return a credential.');
        },
      });
      google.accounts.id.renderButton(containerRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: 320,
      });
    }, 200);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [clientId]);

  if (!clientId) {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
        Google sign-in is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID.
      </p>
    );
  }

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <div
        ref={containerRef}
        className={disabled ? 'pointer-events-none opacity-60' : undefined}
        aria-busy={disabled}
      />
    </>
  );
}
