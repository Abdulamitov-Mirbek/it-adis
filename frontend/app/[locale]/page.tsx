import { Navbar }   from "@/components/layout/Navbar";
import { Footer }   from "@/components/layout/Footer";
import { HashScroll } from "@/components/layout/HashScroll";
import { Hero }     from "@/components/sections/Hero";
import { TechStack } from "@/components/sections/TechStack";
import { About }    from "@/components/sections/About";
import { Teachers } from "@/components/sections/Teachers";
import { Reviews }  from "@/components/sections/Reviews";
import { Contact }  from "@/components/sections/Contact";
import { Journey }  from "@/components/sections/Journey";
import { Faq }      from "@/components/sections/Faq";

export default function Home() {
  return (
    <main>
      <Navbar />
      <Hero />
      <TechStack />
      <About />
      <Journey />
      <Teachers />
      <Reviews />
      <Faq />
      <Contact />
      <Footer />
      <HashScroll />
    </main>
  );
}
