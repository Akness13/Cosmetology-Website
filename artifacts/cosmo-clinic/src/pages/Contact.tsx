import { Layout } from "../components/Layout";
import { MetaTags } from "../components/MetaTags";
import { useTranslation } from "../hooks/useTranslation";
import { BookingForm } from "../components/BookingForm";
import { motion } from "framer-motion";
import { MapPin, Phone, Mail, Clock } from "lucide-react";

export default function Contact() {
  const { t } = useTranslation();

  return (
    <Layout>
      <MetaTags titleKey="nav.contact" />
      
      <div className="bg-card py-20 md:py-32 mt-20 border-b border-border/30">
        <div className="container mx-auto px-6 text-center max-w-3xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-serif mb-6 text-foreground"
          >
            {t("contact.title")}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-muted-foreground"
          >
            {t("contact.subtitle")}
          </motion.p>
        </div>
      </div>

      <div className="py-20 bg-background">
        <div className="container mx-auto px-6">
          <div className="flex flex-col lg:flex-row gap-16">
            
            {/* Contact Info & Map */}
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:w-1/3 flex flex-col gap-12"
            >
              <div className="flex flex-col gap-8">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0 text-primary">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl mb-2 text-foreground">Location</h3>
                    <p className="text-muted-foreground">{t("common.address")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0 text-primary">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl mb-2 text-foreground">Phone</h3>
                    <p className="text-muted-foreground">{t("common.phoneLabel")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0 text-primary">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl mb-2 text-foreground">Email</h3>
                    <p className="text-muted-foreground">info@estetica.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0 text-primary">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl mb-2 text-foreground">Hours</h3>
                    <p className="text-muted-foreground">{t("common.workingHours")}</p>
                  </div>
                </div>
              </div>

              {/* Minimalist Map Placeholder (since iframe embeds break sometimes without key, using a styled div) */}
              <div className="w-full h-64 bg-card border border-border/50 rounded-sm flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                <div className="text-center z-10">
                  <MapPin className="w-8 h-8 text-primary mx-auto mb-2 opacity-50" />
                  <span className="text-muted-foreground font-serif tracking-widest uppercase text-sm">Parisian Boulevard</span>
                </div>
              </div>
            </motion.div>

            {/* Booking Form */}
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="lg:w-2/3 bg-card p-8 md:p-12 rounded-sm border border-border/50 shadow-xl shadow-black/5"
            >
              <h2 className="text-3xl font-serif mb-8 text-foreground">{t("contact.formTitle")}</h2>
              <BookingForm />
            </motion.div>

          </div>
        </div>
      </div>
    </Layout>
  );
}
