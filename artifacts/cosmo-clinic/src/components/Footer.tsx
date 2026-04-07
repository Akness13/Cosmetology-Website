import { useTranslation } from "../hooks/useTranslation";
import { Link } from "wouter";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="bg-card border-t border-border/50 py-16 mt-auto">
      <div className="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="md:col-span-2">
          <Link href="/" className="text-2xl font-serif tracking-widest text-foreground mb-6 block">
            ESTÉTICA
          </Link>
          <p className="text-muted-foreground max-w-sm font-sans leading-relaxed">
            {t("home.aboutIntroDesc")}
          </p>
        </div>

        <div>
          <h4 className="font-serif text-lg mb-6 text-foreground">{t("nav.contact")}</h4>
          <ul className="space-y-4 text-sm text-muted-foreground">
            <li>{t("common.address")}</li>
            <li>{t("common.phoneLabel")}</li>
            <li>info@estetica.com</li>
            <li>{t("common.workingHours")}</li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg mb-6 text-foreground">{t("nav.services")}</h4>
          <ul className="space-y-4 text-sm text-muted-foreground">
            <li>
              <Link href="/services" className="hover:text-primary transition-colors">
                {t("services.items.0.name")}
              </Link>
            </li>
            <li>
              <Link href="/services" className="hover:text-primary transition-colors">
                {t("services.items.1.name")}
              </Link>
            </li>
            <li>
              <Link href="/services" className="hover:text-primary transition-colors">
                {t("services.items.2.name")}
              </Link>
            </li>
            <li>
              <Link href="/services" className="hover:text-primary transition-colors">
                {t("services.items.4.name")}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      
      <div className="container mx-auto px-6 mt-16 pt-8 border-t border-border/50 text-center text-sm text-muted-foreground/60">
        &copy; {new Date().getFullYear()} Estética. All rights reserved.
      </div>
    </footer>
  );
}
