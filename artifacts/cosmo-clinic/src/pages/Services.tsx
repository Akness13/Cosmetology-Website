import { Layout } from "../components/Layout";
import { MetaTags } from "../components/MetaTags";
import { useTranslation } from "../hooks/useTranslation";
import { motion } from "framer-motion";
import { BookingModal } from "../components/BookingModal";
import { Button } from "../components/ui/button";

export default function Services() {
  const { t } = useTranslation();

  const servicesList = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <Layout>
      <MetaTags titleKey="nav.services" />
      
      <div className="bg-card py-20 md:py-32 mt-20 border-b border-border/30">
        <div className="container mx-auto px-6 text-center max-w-3xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-serif mb-6 text-foreground"
          >
            {t("services.title")}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-muted-foreground"
          >
            {t("services.subtitle")}
          </motion.p>
        </div>
      </div>

      <div className="py-20 bg-background">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {servicesList.map((idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: (idx % 3) * 0.1 }}
                className="group flex flex-col p-8 border border-border/50 hover:border-primary/50 bg-card/30 hover:bg-card transition-all duration-300 rounded-sm"
              >
                <div className="flex-1 mb-8">
                  <h3 className="text-2xl font-serif mb-4 text-foreground group-hover:text-primary transition-colors">
                    {t(`services.items.${idx}.name`)}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {t(`services.items.${idx}.desc`)}
                  </p>
                </div>
                
                <div className="pt-6 border-t border-border/50 flex items-center justify-between">
                  <span className="font-medium text-foreground tracking-wide">
                    {t(`services.items.${idx}.price`)}
                  </span>
                  <BookingModal>
                    <Button variant="ghost" className="text-primary hover:bg-primary/10 hover:text-primary rounded-none">
                      {t("common.bookNow")}
                    </Button>
                  </BookingModal>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
