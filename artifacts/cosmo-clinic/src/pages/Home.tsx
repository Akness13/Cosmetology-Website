import { Layout } from "../components/Layout";
import { MetaTags } from "../components/MetaTags";
import { useTranslation } from "../hooks/useTranslation";
import { motion } from "framer-motion";
import { BookingModal } from "../components/BookingModal";
import { Button } from "../components/ui/button";
import { ArrowRight, Star } from "lucide-react";
import { Link } from "wouter";
import heroClinic from "../assets/hero-clinic.png";
import clinicInterior from "../assets/clinic-interior.png";
import beforeLips from "../assets/before-lips.png";
import afterLips from "../assets/after-lips.png";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
};

export default function Home() {
  const { t } = useTranslation();

  return (
    <Layout>
      <MetaTags titleKey="nav.home" />
      
      {/* Hero Section */}
      <section className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={heroClinic} 
            alt="Clinic Interior" 
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-background/40 backdrop-blur-[2px]"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent"></div>
        </div>
        
        <div className="container relative z-10 mx-auto px-6 text-center mt-20">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.2 } }
            }}
            className="max-w-3xl mx-auto"
          >
            <motion.h1 
              variants={fadeUp}
              className="text-5xl md:text-7xl font-serif text-foreground leading-tight mb-6"
            >
              {t("home.heroTitle")}
            </motion.h1>
            <motion.p 
              variants={fadeUp}
              className="text-lg md:text-xl text-foreground/80 font-light mb-10 max-w-xl mx-auto"
            >
              {t("home.heroSubtitle")}
            </motion.p>
            <motion.div variants={fadeUp}>
              <BookingModal>
                <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none px-8 py-6 text-lg tracking-wide shadow-xl shadow-primary/20">
                  {t("common.bookNow")}
                </Button>
              </BookingModal>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Intro Section */}
      <section className="py-24 md:py-32 bg-background">
        <div className="container mx-auto px-6">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={fadeUp}
            className="flex flex-col md:flex-row gap-16 items-center"
          >
            <div className="md:w-1/2">
              <img 
                src={clinicInterior} 
                alt="Philosophy" 
                className="w-full h-[500px] object-cover rounded-sm shadow-2xl shadow-accent/50"
              />
            </div>
            <div className="md:w-1/2 max-w-lg">
              <h2 className="text-sm font-semibold tracking-[0.2em] text-primary uppercase mb-4">
                Philosophy
              </h2>
              <h3 className="text-4xl font-serif mb-6 text-foreground">
                {t("home.aboutIntroTitle")}
              </h3>
              <p className="text-muted-foreground leading-relaxed text-lg mb-8">
                {t("home.aboutIntroDesc")}
              </p>
              <Link href="/about" className="inline-flex items-center font-medium hover:text-primary transition-colors">
                {t("nav.about")} <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Services Preview Section */}
      <section className="py-24 bg-card border-y border-border/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-serif mb-4 text-foreground">{t("home.servicesPreviewTitle")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">{t("home.servicesPreviewDesc")}</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[0, 1, 2].map((idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.6 }}
                className="group p-8 bg-background border border-border/50 hover:border-primary/30 transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-primary/5"
              >
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <span className="text-primary text-xl font-serif">0{idx + 1}</span>
                </div>
                <h3 className="text-xl font-serif mb-3 text-foreground">{t(`services.items.${idx}.name`)}</h3>
                <p className="text-muted-foreground mb-6 text-sm leading-relaxed">{t(`services.items.${idx}.desc`)}</p>
                <Link href="/services" className="text-sm font-medium tracking-wider text-primary flex items-center group-hover:gap-2 transition-all">
                  Read More <ArrowRight className="ml-1 h-3 w-3" />
                </Link>
              </motion.div>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Link href="/services">
              <Button variant="outline" className="rounded-none border-primary text-primary hover:bg-primary hover:text-primary-foreground">
                View All Services
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Before/After Preview */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row items-end justify-between mb-12">
            <div className="max-w-lg mb-6 md:mb-0">
              <h2 className="text-4xl font-serif mb-4 text-foreground">{t("home.beforeAfterTitle")}</h2>
              <p className="text-muted-foreground">{t("home.beforeAfterDesc")}</p>
            </div>
            <Link href="/gallery">
              <Button variant="ghost" className="hover:bg-primary/5">
                View Gallery <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <BeforeAfterSlider 
              beforeImage={beforeLips} 
              afterImage={afterLips} 
              className="h-[400px] md:h-[600px] rounded-sm shadow-2xl" 
            />
          </motion.div>
        </div>
      </section>

    </Layout>
  );
}
