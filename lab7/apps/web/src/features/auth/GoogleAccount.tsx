import { useMutation, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { titleOf } from "../../api/errors";
import { fetchProviders, startGoogleLink } from "../../api/queries";
import { authKeys } from "../../api/queryKeys";
import { oauthErrorText } from "./oauthErrors";

export function GoogleAccount() {
  const [searchParams] = useSearchParams();
  const oauthError = oauthErrorText(searchParams.get("oauthError"));

  const providers = useQuery({
    queryKey: [...authKeys.all, "providers"],
    queryFn: fetchProviders,
  });

  const link = useMutation({
    mutationFn: startGoogleLink,
    onSuccess: (url) => window.location.assign(url),
  });

  return (
    <>
      {oauthError && <p role="alert">{oauthError}</p>}
      {link.isError && <p role="alert">{titleOf(link.error)}</p>}

      {providers.data?.google && <p className="status">Google прив'язано.</p>}
      {providers.data && !providers.data.google && (
        <button
          type="button"
          className="more"
          disabled={link.isPending}
          onClick={() => link.mutate()}
        >
          Прив'язати Google
        </button>
      )}
    </>
  );
}
