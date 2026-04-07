import { Link, useLocation } from "wouter";
import { useTranslation } from "../hooks/useTranslation";
import { useLanguage } from "../contexts/LanguageContext";
import { BookingModal } from "./BookingModal";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";
import { Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function Navbar() {
  const { t, language } = useTranslation();
  const { setLanguage } = useLanguage();
  const [location] = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/services", label: t("nav.services") },
    { href: "/about", label: t("nav.about") },
    { href: "/gallery", label: t("nav.gallery") },
    { href: "/pricing", label: t("nav.pricing") },
    { href: "/contact", label: t("nav.contact") },
  ];

  const toggleLanguage = () => {
    setLanguage(language === "ru" ? "ro" : "ru");
  };

  return (
    <>
      <header
        className={cn(
          "fixed top-0 w-full z-50 transition-all duration-500 border-b border-transparent",
          isScrolled 
            ? "bg-background/80 backdrop-blur-md border-border/50 shadow-sm py-4" 
            : "bg-transparent py-6"
        )}
      >
        <div className="container mx-auto px-6 flex items-center justify-between">
          <Link href="/" className="text-2xl font-serif tracking-widest text-foreground z-50 relative" data-testid="link-home">
            ESTÉTICA
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link 
                key={link.href} 
                href={link.href}
                className={cn(
                  "text-sm uppercase tracking-wider transition-colors hover:text-primary",
                  location === link.href ? "text-primary" : "text-foreground/80"
                )}
                data-testid={`link-nav-${link.href.replace("/", "") || "home"}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-6">
            <button 
              onClick={toggleLanguage}
              className="text-sm font-medium tracking-widest hover:text-primary transition-colors text-foreground/80 flex items-center gap-2"
              data-testid="btn-lang-toggle"
            >
              <span className={cn(language === "ru" ? "text-primary" : "")}>RU</span>
              <span className="text-muted-foreground/30">|</span>
              <span className={cn(language === "ro" ? "text-primary" : "")}>RO</span>
            </button>

            <BookingModal>
              <Button 
                variant="outline" 
                className="rounded-none border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all"
                data-testid="btn-book-nav"
              >
                {t("common.bookNow")}
              </Button>
            </BookingModal>
          </div>

          {/* Mobile Toggle */}
          <button 
            className="md:hidden z-50 relative text-foreground"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-40 bg-background pt-24 px-6 flex flex-col h-screen"
          >
            <nav className="flex flex-col gap-6 mt-8">
              {navLinks.map((link) => (
                <Link 
                  key={link.href} 
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "text-2xl font-serif transition-colors",
                    location === link.href ? "text-primary" : "text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            
            <div className="mt-auto mb-12 flex flex-col gap-8">
              <button 
                onClick={toggleLanguage}
                className="text-lg font-medium tracking-widest flex items-center gap-4 text-foreground/80"
              >
                <span className={cn(language === "ru" ? "text-primary" : "")}>RU</span>
                <span className="text-muted-foreground/30">|</span>
                <span className={cn(language === "ro" ? "text-primary" : "")}>RO</span>
              </button>

              <BookingModal>
                <Button 
                  className="w-full rounded-none bg-primary text-primary-foreground py-6 text-lg"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t("common.bookNow")}
                </Button>
              </BookingModal>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
