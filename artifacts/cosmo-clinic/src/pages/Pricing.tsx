import { Layout } from "../components/Layout";
import { MetaTags } from "../components/MetaTags";
import { useTranslation } from "../hooks/useTranslation";
import { motion } from "framer-motion";
import { BookingModal } from "../components/BookingModal";
import { Button } from "../components/ui/button";

export default function Pricing() {
  const { t } = useTranslation();

  const categories = [
    {
      title: t("pricing.categories.injections"),
      items: [
        { id: 0, popular: true },
        { id: 1, popular: false },
        { id: 3, popular: false },
        { id: 4, popular: false },
        { id: 5, popular: false },
      ]
    },
    {
      title: t("pricing.categories.hardware"),
      items: [
        { id: 2, popular: true },
      ]
    },
    {
      title: t("pricing.categories.aesthetic"),
      items: [
        { id: 6, popular: false },
        { id: 7, popular: false },
      ]
    }
  ];

  return (
    <Layout>
      <MetaTags titleKey="nav.pricing" />
      
      <div className="bg-card py-20 md:py-32 mt-20 border-b border-border/30">
        <div className="container mx-auto px-6 text-center max-w-3xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-serif mb-6 text-foreground"
          >
            {t("pricing.title")}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-muted-foreground"
          >
            {t("pricing.subtitle")}
          </motion.p>
        </div>
      </div>

      <div className="py-20 bg-background">
        <div className="container mx-auto px-6 max-w-4xl">
          
          {categories.map((category, catIdx) => (
            <motion.div 
              key={catIdx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="mb-16 last:mb-0"
            >
              <h2 className="text-2xl font-serif mb-8 text-foreground pb-4 border-b border-border/50">
                {category.title}
              </h2>
              
              <div className="flex flex-col gap-4">
                {category.items.map((item) => (
                  <div 
                    key={item.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-6 rounded-sm transition-colors border ${
                      item.popular ? 'border-primary/30 bg-primary/5 shadow-sm' : 'border-border/50 bg-card hover:border-primary/20'
                    }`}
                  >
                    <div className="flex-1 mb-4 sm:mb-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-lg font-medium text-foreground">{t(`services.items.${item.id}.name`)}</h3>
                        {item.popular && (
                          <span className="text-[10px] uppercase tracking-wider bg-primary text-primary-foreground px-2 py-0.5 rounded-sm">
                            {t("pricing.popular")}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-1">{t(`services.items.${item.id}.desc`)}</p>
                    </div>
                    
                    <div className="flex items-center justify-between sm:justify-end sm:gap-8 w-full sm:w-auto">
                      <span className="text-lg font-serif text-foreground whitespace-nowrap">
                        {t(`services.items.${item.id}.price`)}
                      </span>
                      <BookingModal>
                        <Button variant={item.popular ? "default" : "outline"} size="sm" className="rounded-none">
                          {t("common.bookNow")}
                        </Button>
                      </BookingModal>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}

        </div>
      </div>
    </Layout>
  );
}
