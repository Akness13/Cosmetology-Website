import { Layout } from "../components/Layout";
import { MetaTags } from "../components/MetaTags";
import { useTranslation } from "../hooks/useTranslation";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";
import { motion } from "framer-motion";

import beforeLips from "../assets/before-lips.png";
import afterLips from "../assets/after-lips.png";
import beforeWrinkles from "../assets/before-wrinkles.png";
import afterWrinkles from "../assets/after-wrinkles.png";
import beforeSkin from "../assets/before-skin.png";
import afterSkin from "../assets/after-skin.png";
import beforeJawline from "../assets/before-jawline.png";
import afterJawline from "../assets/after-jawline.png";

export default function Gallery() {
  const { t } = useTranslation();

  const pairs = [
    { before: beforeLips, after: afterLips, label: "Lip Augmentation" },
    { before: beforeWrinkles, after: afterWrinkles, label: "Botulinum Therapy" },
    { before: beforeSkin, after: afterSkin, label: "Laser Resurfacing" },
    { before: beforeJawline, after: afterJawline, label: "Jawline Contouring" },
  ];

  return (
    <Layout>
      <MetaTags titleKey="nav.gallery" />
      
      <div className="bg-card py-20 md:py-32 mt-20 border-b border-border/30">
        <div className="container mx-auto px-6 text-center max-w-3xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-serif mb-6 text-foreground"
          >
            {t("gallery.title")}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-muted-foreground"
          >
            {t("gallery.subtitle")}
          </motion.p>
        </div>
      </div>

      <div className="py-20 bg-background">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {pairs.map((pair, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="flex flex-col gap-4"
              >
                <div className="h-[400px] w-full rounded-sm overflow-hidden shadow-lg border border-border/50">
                  <BeforeAfterSlider 
                    beforeImage={pair.before} 
                    afterImage={pair.after} 
                  />
                </div>
                <div className="text-center font-serif text-lg text-foreground/80 tracking-wide">
                  {pair.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
