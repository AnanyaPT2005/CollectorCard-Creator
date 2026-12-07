import { useEffect, useState } from "react";
import { db } from "../db/db";

export function useAssetUrl(assetId?: string) {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    if (!assetId) { setUrl(undefined); return; }
    let objectUrl: string | undefined;
    let cancelled = false;

    db.assets.get(assetId).then(asset => {
      if (asset && !cancelled) {
        objectUrl = URL.createObjectURL(asset.blob);
        setUrl(objectUrl);
      }
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl); // free memory
    };
  }, [assetId]);

  return url;
}