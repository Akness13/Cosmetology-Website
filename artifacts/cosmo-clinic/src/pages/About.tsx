import { Layout } from "../components/Layout";
import { MetaTags } from "../components/MetaTags";
import { useTranslation } from "../hooks/useTranslation";
import { motion } from "framer-motion";
import doctorProfile from "../assets/doctor-profile.png";
import { Award, Heart, ShieldCheck } from "lucide-react";

export default function About() {
  const { t } = useTranslation();

  return (
    <Layout>
      <MetaTags titleKey="nav.about" />
      
      <div className="py-32 mt-10 bg-background overflow-hidden">
        <div className="container mx-auto px-6">
          <div className="flex flex-col lg:flex-row gap-16 items-center">
            
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="lg:w-1/2 relative"
            >
              <div className="absolute inset-0 bg-primary/10 transform translate-x-4 translate-y-4 rounded-sm -z-10"></div>
              <img 
                src={doctorProfile} 
                alt="Dr. Elena Morozova" 
                className="w-full h-auto max-w-md mx-auto object-cover rounded-sm shadow-2xl"
              />
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="lg:w-1/2 max-w-xl"
            >
              <h1 className="text-4xl md:text-5xl font-serif mb-4 text-foreground">
                {t("about.title")}
              </h1>
              <h2 className="text-xl text-primary font-medium tracking-wide mb-8">
                {t("about.subtitle")}
              </h2>
              
              <div className="prose prose-lg prose-p:text-muted-foreground prose-p:leading-relaxed mb-12">
                <p>{t("about.content")}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="flex flex-col items-center text-center p-4 bg-card border border-border/50 rounded-sm">
                  <Award className="w-8 h-8 text-primary mb-3" strokeWidth={1.5} />
                  <span className="text-sm font-medium">{t("about.badges.experience")}</span>
                </div>
                <div className="flex flex-col items-center text-center p-4 bg-card border border-border/50 rounded-sm">
                  <Heart className="w-8 h-8 text-primary mb-3" strokeWidth={1.5} />
                  <span className="text-sm font-medium">{t("about.badges.clients")}</span>
                </div>
                <div className="flex flex-col items-center text-center p-4 bg-card border border-border/50 rounded-sm">
                  <ShieldCheck className="w-8 h-8 text-primary mb-3" strokeWidth={1.5} />
                  <span className="text-sm font-medium">{t("about.badges.certified")}</span>
                </div>
              </div>
            </motion.div>

          </div>
        </div>
      </div>
    </Layout>
  );
}
