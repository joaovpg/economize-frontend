import { useEffect, useState } from "react";

const NOTICE_DELAY_MS = 4000;

function DelayedNotice() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setIsVisible(true), NOTICE_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!isVisible) {
    return null;
  }

  return (
    <p className="m-0 text-center text-caption text-muted">
      Estamos preparando tudo. Isso pode levar alguns segundos.
    </p>
  );
}

type SlowSubmitNoticeProps = {
  /** Indica se o envio do formulário está em andamento. */
  isSubmitting: boolean;
};

/** Avisa que o envio está demorando mais que o normal, como quando a API sai do repouso. */
export function SlowSubmitNotice({ isSubmitting }: SlowSubmitNoticeProps) {
  return (
    <output aria-live="polite" className="contents">
      {isSubmitting && <DelayedNotice />}
    </output>
  );
}
