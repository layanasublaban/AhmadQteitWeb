import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Ticker } from './components/Ticker';
import { Flow } from './components/Flow';
import { Story } from './components/Story';
import { Results } from './components/Results';
import { Clients } from './components/Clients';
import { Community } from './components/Community';
import { Apply } from './components/Apply';
import { Footer } from './components/Footer';
import { useReveal } from './hooks/useReveal';

export default function App() {
  useReveal();
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Ticker />
        <Results />
        <Clients />
        <Flow />
        <Story />
        <Community />
        <Apply />
      </main>
      <Footer />
    </>
  );
}
