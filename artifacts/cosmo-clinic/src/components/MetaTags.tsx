import { useEffect } from "react";
import { useTranslation } from "../hooks/useTranslation";

interface MetaTagsProps {
  titleKey?: string;
  descriptionKey?: string;
}

export function MetaTags({ titleKey, descriptionKey }: MetaTagsProps) {
  const { t } = useTranslation();

  useEffect(() => {
    const siteName = t("common.clinicName");
    const title = titleKey ? `${t(titleKey)} | ${siteName}` : siteName;
    document.title = title;

    if (descriptionKey) {
      let metaDescription = document.querySelector('meta[name="description"]');
      if (!metaDescription) {
        metaDescription = document.createElement("meta");
        metaDescription.setAttribute("name", "description");
        document.head.appendChild(metaDescription);
      }
      metaDescription.setAttribute("content", t(descriptionKey));
    }
  }, [titleKey, descriptionKey, t]);

  return null;
}
